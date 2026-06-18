import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';
import { createStaticServer } from './serve-dist.mjs';

const host = '127.0.0.1';
const port = 0;
let url;
const chromePath = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const artifactsDir = fileURLToPath(new URL('../test-artifacts/', import.meta.url));

function listen(server) {
  return new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(port, host, resolve);
  });
}

async function inspectCanvas(page) {
  return page.evaluate(() => {
    const canvas = document.querySelector('#game');
    const bounds = canvas.getBoundingClientRect();
    const sample = document.createElement('canvas');
    sample.width = 96;
    sample.height = 54;
    const context = sample.getContext('2d', { willReadFrequently: true });
    context.drawImage(canvas, 0, 0, sample.width, sample.height);
    const pixels = context.getImageData(0, 0, sample.width, sample.height).data;
    let brightPixels = 0;
    let colorVariance = 0;
    for (let index = 0; index < pixels.length; index += 4) {
      const red = pixels[index];
      const green = pixels[index + 1];
      const blue = pixels[index + 2];
      const alpha = pixels[index + 3];
      const brightness = red + green + blue;
      if (alpha > 10 && brightness > 42) brightPixels += 1;
      colorVariance += Math.abs(red - green) + Math.abs(green - blue) + Math.abs(blue - red);
    }
    return {
      width: Math.round(bounds.width),
      height: Math.round(bounds.height),
      brightRatio: brightPixels / (sample.width * sample.height),
      colorVariance: Math.round(colorVariance / (sample.width * sample.height)),
      menuHidden: document.querySelector('#menu').classList.contains('is-hidden'),
      speed: document.querySelector('#speedValue').textContent,
      carAssetStatus: window.__carAssetStatus,
    };
  });
}

async function verifyViewport(browser, name, viewport, isMobile = false) {
  const context = await browser.newContext({
    viewport,
    isMobile,
    hasTouch: isMobile,
    deviceScaleFactor: 1,
  });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });

  await page.goto(url, { waitUntil: 'networkidle' });
  await page.waitForSelector('#game');
  await page.waitForFunction(() => window.__carAssetReady === true, null, { timeout: 5000 }).catch(() => {});
  await page.waitForTimeout(700);
  if (name === 'desktop') {
    await page.screenshot({ path: join(artifactsDir, 'showroom.png') });
  }
  await page.click('#startButton');
  await page.keyboard.down('ArrowRight');
  await page.keyboard.down('Shift');
  await page.waitForTimeout(900);
  await page.keyboard.up('Shift');
  await page.keyboard.up('ArrowRight');
  await page.screenshot({ path: join(artifactsDir, `${name}.png`) });
  const canvas = await inspectCanvas(page);
  await context.close();

  if (errors.length > 0) {
    throw new Error(`${name}: browser errors: ${errors.join(' | ')}`);
  }
  if (canvas.width < viewport.width * 0.95 || canvas.height < viewport.height * 0.95) {
    throw new Error(`${name}: canvas is not filling the viewport: ${canvas.width}x${canvas.height}`);
  }
  if (!canvas.menuHidden) {
    throw new Error(`${name}: menu did not close after starting`);
  }
  if (canvas.brightRatio < 0.08 || canvas.colorVariance < 8) {
    throw new Error(`${name}: canvas appears blank or too flat: ${JSON.stringify(canvas)}`);
  }

  return { name, ...canvas };
}

await mkdir(artifactsDir, { recursive: true });
const server = createStaticServer({ host, port });
await listen(server);
const address = server.address();
url = `http://${host}:${address.port}`;

let browser;
try {
  browser = await chromium.launch({
    executablePath: chromePath,
    headless: true,
    args: ['--enable-webgl', '--ignore-gpu-blocklist', '--use-angle=default'],
  });
  const results = [];
  results.push(await verifyViewport(browser, 'desktop', { width: 1440, height: 900 }));
  results.push(await verifyViewport(browser, 'mobile', { width: 390, height: 844 }, true));
  console.log(JSON.stringify({ ok: true, url, artifactsDir, results }, null, 2));
} finally {
  if (browser) await browser.close();
  await new Promise((resolve) => server.close(resolve));
}
