import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js';
import './style.css';

const canvas = document.querySelector('#game');
const speedValue = document.querySelector('#speedValue');
const scoreValue = document.querySelector('#scoreValue');
const comboValue = document.querySelector('#comboValue');
const nitroBar = document.querySelector('#nitroBar');
const damageBar = document.querySelector('#damageBar');
const menu = document.querySelector('#menu');
const menuEyebrow = document.querySelector('#menuEyebrow');
const menuTitle = document.querySelector('#menuTitle');
const menuScore = document.querySelector('#menuScore');
const startButton = document.querySelector('#startButton');
const restartButton = document.querySelector('#restartButton');
const garageClass = document.querySelector('#garageClass');
const garageName = document.querySelector('#garageName');
const garageStats = document.querySelector('#garageStats');
const garagePrev = document.querySelector('#garagePrev');
const garageNext = document.querySelector('#garageNext');
const garageChips = document.querySelector('#garageChips');

const ROAD_WIDTH = 26;
const LANE_WIDTH = ROAD_WIDTH / 4;
const SEGMENT_LENGTH = 18;
const SEGMENT_COUNT = 80;
const CAR_Z = 8;
const MAX_HEALTH = 100;
const MAX_NITRO = 100;
const ENEMY_COUNT = 16;
const BOOST_COUNT = 10;
const BUILDING_COUNT = 100;
const POLE_COUNT = 72;
const ROAD_DETAIL_COUNT = 92;
const GANTRY_COUNT = 12;
const BARRIER_SPACING = 4.2;
const BARRIER_COUNT = Math.ceil((SEGMENT_COUNT * SEGMENT_LENGTH) / BARRIER_SPACING);
const laneOffsets = [-9.2, -3.1, 3.1, 9.2];

const renderer = new THREE.WebGLRenderer({
  canvas,
  antialias: true,
  preserveDrawingBuffer: true,
  powerPreference: 'high-performance',
});
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.48;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x101923);
scene.fog = new THREE.Fog(0x101923, 110, 760);

const camera = new THREE.PerspectiveCamera(58, window.innerWidth / window.innerHeight, 0.1, 1200);
camera.position.set(0, 6.8, 25);

const clock = new THREE.Clock();
const state = {
  started: false,
  paused: false,
  gameOver: false,
  distance: 0,
  speed: 0,
  localX: 0,
  lateralVelocity: 0,
  nitro: 72,
  health: MAX_HEALTH,
  score: 0,
  multiplier: 1,
  streakTimer: 0,
  shake: 0,
  wallCooldown: 0,
  selectedCarIndex: 0,
};

const input = {
  left: false,
  right: false,
  accelerate: true,
  brake: false,
  nitro: false,
};

const keyMap = new Map([
  ['arrowleft', 'left'],
  ['a', 'left'],
  ['arrowright', 'right'],
  ['d', 'right'],
  ['arrowup', 'accelerate'],
  ['w', 'accelerate'],
  ['arrowdown', 'brake'],
  ['s', 'brake'],
  ['shift', 'nitro'],
  [' ', 'nitro'],
]);

function makeAsphaltTexture() {
  const textureCanvas = document.createElement('canvas');
  textureCanvas.width = 1024;
  textureCanvas.height = 1024;
  const context = textureCanvas.getContext('2d');
  context.fillStyle = '#181b1f';
  context.fillRect(0, 0, textureCanvas.width, textureCanvas.height);

  for (let i = 0; i < 18000; i += 1) {
    const value = 28 + Math.floor(Math.random() * 42);
    const alpha = 0.06 + Math.random() * 0.16;
    context.fillStyle = `rgba(${value}, ${value + 4}, ${value + 8}, ${alpha})`;
    context.fillRect(Math.random() * 1024, Math.random() * 1024, 1 + Math.random() * 2.2, 1 + Math.random() * 2.2);
  }

  for (let i = 0; i < 72; i += 1) {
    const x = Math.random() * 1024;
    const y = Math.random() * 1024;
    const length = 32 + Math.random() * 150;
    context.save();
    context.translate(x, y);
    context.rotate((Math.random() - 0.5) * 0.9);
    context.fillStyle = `rgba(7, 9, 11, ${0.18 + Math.random() * 0.18})`;
    context.fillRect(-length / 2, -0.8, length, 1.4 + Math.random() * 1.4);
    context.restore();
  }

  const texture = new THREE.CanvasTexture(textureCanvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(2.2, 8.4);
  texture.anisotropy = 16;
  return texture;
}

const asphaltTexture = makeAsphaltTexture();

function makeConcreteTexture() {
  const textureCanvas = document.createElement('canvas');
  textureCanvas.width = 768;
  textureCanvas.height = 768;
  const context = textureCanvas.getContext('2d');
  context.fillStyle = '#303942';
  context.fillRect(0, 0, textureCanvas.width, textureCanvas.height);

  for (let y = 0; y < 768; y += 96) {
    for (let x = 0; x < 768; x += 96) {
      const value = 42 + Math.floor(Math.random() * 36);
      context.fillStyle = `rgb(${value}, ${value + 5}, ${value + 8})`;
      context.fillRect(x + 1, y + 1, 94, 94);
      context.strokeStyle = 'rgba(12, 16, 20, 0.55)';
      context.lineWidth = 2;
      context.strokeRect(x + 1, y + 1, 94, 94);
    }
  }

  for (let i = 0; i < 6000; i += 1) {
    const value = 70 + Math.floor(Math.random() * 42);
    context.fillStyle = `rgba(${value}, ${value + 5}, ${value + 9}, 0.12)`;
    context.fillRect(Math.random() * 768, Math.random() * 768, 1.2, 1.2);
  }

  const texture = new THREE.CanvasTexture(textureCanvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(3, 14);
  texture.anisotropy = 16;
  return texture;
}

function makePatchTexture() {
  const textureCanvas = document.createElement('canvas');
  textureCanvas.width = 512;
  textureCanvas.height = 512;
  const context = textureCanvas.getContext('2d');
  context.fillStyle = '#0f1215';
  context.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 4500; i += 1) {
    const value = 20 + Math.floor(Math.random() * 32);
    context.fillStyle = `rgba(${value}, ${value + 2}, ${value + 4}, ${0.1 + Math.random() * 0.22})`;
    context.fillRect(Math.random() * 512, Math.random() * 512, 1 + Math.random() * 2, 1 + Math.random() * 2);
  }
  const texture = new THREE.CanvasTexture(textureCanvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(1, 3);
  texture.anisotropy = 12;
  return texture;
}

const concreteTexture = makeConcreteTexture();
const patchTexture = makePatchTexture();

const materials = {
  road: new THREE.MeshStandardMaterial({ color: 0xffffff, map: asphaltTexture, roughness: 0.9, metalness: 0.03 }),
  shoulder: new THREE.MeshStandardMaterial({ color: 0x2b3034, roughness: 0.82, metalness: 0.08 }),
  sidewalk: new THREE.MeshStandardMaterial({ color: 0xffffff, map: concreteTexture, roughness: 0.74, metalness: 0.06 }),
  roadPatch: new THREE.MeshStandardMaterial({ color: 0xffffff, map: patchTexture, roughness: 0.96, metalness: 0.02 }),
  roadRubber: new THREE.MeshBasicMaterial({ color: 0x050607, transparent: true, opacity: 0.42, depthWrite: false }),
  reflector: new THREE.MeshStandardMaterial({ color: 0xfff0d0, emissive: 0xffbc4d, emissiveIntensity: 2.1, roughness: 0.2, metalness: 0.2 }),
  lane: new THREE.MeshStandardMaterial({ color: 0xdcecff, roughness: 0.42, metalness: 0.1, emissive: 0x101820 }),
  curbRed: new THREE.MeshStandardMaterial({ color: 0xe53155, roughness: 0.6, metalness: 0.12, emissive: 0x2d0610 }),
  curbWhite: new THREE.MeshStandardMaterial({ color: 0xf5f7fb, roughness: 0.58, metalness: 0.08 }),
  rail: new THREE.MeshStandardMaterial({ color: 0x68717c, roughness: 0.38, metalness: 0.5 }),
  glass: new THREE.MeshPhysicalMaterial({
    color: 0x5edcff,
    roughness: 0.04,
    metalness: 0,
    transmission: 0.18,
    transparent: true,
    opacity: 0.48,
    clearcoat: 1,
    clearcoatRoughness: 0.06,
  }),
  darkGlass: new THREE.MeshPhysicalMaterial({
    color: 0x07141d,
    roughness: 0.08,
    metalness: 0.06,
    transparent: true,
    opacity: 0.74,
    clearcoat: 1,
    clearcoatRoughness: 0.04,
  }),
  tire: new THREE.MeshStandardMaterial({ color: 0x050607, roughness: 0.8, metalness: 0.02 }),
  carbon: new THREE.MeshStandardMaterial({ color: 0x030507, roughness: 0.44, metalness: 0.18 }),
  rim: new THREE.MeshStandardMaterial({ color: 0x1b2027, roughness: 0.2, metalness: 0.88 }),
  brake: new THREE.MeshStandardMaterial({ color: 0xd81f3f, roughness: 0.36, metalness: 0.34, emissive: 0x170207 }),
  chrome: new THREE.MeshStandardMaterial({ color: 0xa9b7c5, roughness: 0.2, metalness: 0.8 }),
  headlight: new THREE.MeshStandardMaterial({ color: 0xeaf9ff, emissive: 0xb3f4ff, emissiveIntensity: 2.6 }),
  tail: new THREE.MeshStandardMaterial({ color: 0xff204c, emissive: 0xff204c, emissiveIntensity: 1.4 }),
  boost: new THREE.MeshStandardMaterial({ color: 0x27d8ff, emissive: 0x24bfff, emissiveIntensity: 1.8, roughness: 0.16, metalness: 0.45 }),
  ground: new THREE.MeshStandardMaterial({ color: 0x07090c, roughness: 0.96 }),
  showroomFloor: new THREE.MeshPhysicalMaterial({
    color: 0x24303a,
    roughness: 0.28,
    metalness: 0.16,
    clearcoat: 0.65,
    clearcoatRoughness: 0.1,
  }),
  showroomWall: new THREE.MeshStandardMaterial({ color: 0x17232d, roughness: 0.72, metalness: 0.08 }),
  lightStrip: new THREE.MeshStandardMaterial({ color: 0xb7f5ff, emissive: 0x70e8ff, emissiveIntensity: 2.8 }),
};

function makePaintMaterial(color, emissive = 0x000000) {
  return new THREE.MeshPhysicalMaterial({
    color,
    roughness: 0.18,
    metalness: 0.58,
    clearcoat: 1,
    clearcoatRoughness: 0.06,
    sheen: 0.35,
    emissive,
    emissiveIntensity: 0.16,
  });
}

const paintMaterials = [
  makePaintMaterial(0x39ff58, 0x062910),
  makePaintMaterial(0xff253d, 0x2f0308),
  makePaintMaterial(0xffd21f, 0x2c2103),
  makePaintMaterial(0x1977ff, 0x02132d),
  makePaintMaterial(0x07894f, 0x031d12),
  makePaintMaterial(0xf4f7ff, 0x0b1018),
];

const GARAGE_CARS = [
  {
    name: 'Apex Vanta R',
    className: 'S CLASS',
    stats: { speed: 94, nitro: 90, handling: 84 },
    material: paintMaterials[0],
    accent: 0x39ff58,
    x: 0.1,
    z: -7.8,
    scale: 1.38,
    yaw: Math.PI - 0.22,
  },
  {
    name: 'Orion Flux GT',
    className: 'A CLASS',
    stats: { speed: 88, nitro: 84, handling: 89 },
    material: paintMaterials[1],
    accent: 0xff345b,
    x: 5.0,
    z: -10.1,
    scale: 1.16,
    yaw: Math.PI + 0.08,
  },
  {
    name: 'Kairo Volt X',
    className: 'S CLASS',
    stats: { speed: 91, nitro: 96, handling: 78 },
    material: paintMaterials[2],
    accent: 0xffd36e,
    x: -4.4,
    z: -10.6,
    scale: 1.14,
    yaw: Math.PI - 0.06,
  },
  {
    name: 'Nebula Strada',
    className: 'A CLASS',
    stats: { speed: 86, nitro: 82, handling: 92 },
    material: paintMaterials[3],
    accent: 0x1977ff,
    x: -8.3,
    z: -12.3,
    scale: 1.0,
    yaw: Math.PI - 0.26,
  },
  {
    name: 'Mistral RX',
    className: 'B CLASS',
    stats: { speed: 80, nitro: 76, handling: 96 },
    material: paintMaterials[4],
    accent: 0x52f27d,
    x: 9.1,
    z: -12.0,
    scale: 1.0,
    yaw: Math.PI + 0.18,
  },
  {
    name: 'Solaris Wraith',
    className: 'A CLASS',
    stats: { speed: 84, nitro: 92, handling: 86 },
    material: paintMaterials[5],
    accent: 0xeaf9ff,
    x: 0.8,
    z: -13.8,
    scale: 0.98,
    yaw: Math.PI + 0.32,
  },
];

const TRAFFIC_SPECS = [
  { kind: 'bus', name: 'Metro Glider', body: 0xffc736, accent: 0x101820, width: 2.6, length: 8.8, height: 2.42, speedRange: [15, 22], collisionWidth: 2.95, collisionLength: 7.7 },
  { kind: 'truck', name: 'Cargo Atlas', body: 0x6c7784, accent: 0xdfe8f3, width: 2.55, length: 9.4, height: 2.82, speedRange: [13, 20], collisionWidth: 3.0, collisionLength: 8.4 },
  { kind: 'suv', name: 'Ridge 4x4', body: 0x324559, accent: 0x95f2ff, width: 2.25, length: 5.6, height: 1.78, speedRange: [21, 33], collisionWidth: 2.55, collisionLength: 5.0 },
  { kind: 'bike', name: 'Pulse Bike', body: 0xe8ecf2, accent: 0xff345b, width: 1.05, length: 3.35, height: 1.2, speedRange: [28, 44], collisionWidth: 1.35, collisionLength: 3.0 },
  { kind: 'ambulance', name: 'Rescue Unit', body: 0xf2f5f8, accent: 0xff315b, width: 2.25, length: 6.15, height: 2.18, speedRange: [19, 30], collisionWidth: 2.65, collisionLength: 5.7 },
  { kind: 'police', name: 'Patrol Cruiser', body: 0xe8f0f8, accent: 0x1b4dff, width: 2.12, length: 5.2, height: 1.52, speedRange: [24, 38], collisionWidth: 2.45, collisionLength: 4.8 },
  { kind: 'taxi', name: 'City Cab', body: 0xffd33f, accent: 0x101820, width: 2.02, length: 4.8, height: 1.42, speedRange: [20, 34], collisionWidth: 2.35, collisionLength: 4.45 },
  { kind: 'van', name: 'Courier Van', body: 0xd8e0ea, accent: 0x25d6ff, width: 2.28, length: 5.9, height: 2.04, speedRange: [17, 27], collisionWidth: 2.65, collisionLength: 5.35 },
  { kind: 'sport', name: 'Street Phantom', body: 0xff253d, accent: 0xff345b, width: 2.1, length: 5.35, height: 1.22, speedRange: [27, 42], collisionWidth: 2.4, collisionLength: 4.8 },
];

const hemiLight = new THREE.HemisphereLight(0xc3ecff, 0x1b1518, 1.78);
scene.add(hemiLight);

const sun = new THREE.DirectionalLight(0xffffff, 3.05);
sun.position.set(-24, 42, 34);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.camera.near = 5;
sun.shadow.camera.far = 140;
sun.shadow.camera.left = -58;
sun.shadow.camera.right = 58;
sun.shadow.camera.top = 58;
sun.shadow.camera.bottom = -58;
scene.add(sun);

const neonBlue = new THREE.PointLight(0x19cfff, 3, 68);
neonBlue.position.set(-12, 7, -10);
scene.add(neonBlue);

const neonRed = new THREE.PointLight(0xff315b, 2.4, 58);
neonRed.position.set(16, 5, -34);
scene.add(neonRed);

const ground = new THREE.Mesh(new THREE.BoxGeometry(900, 0.08, 1700), materials.ground);
ground.position.set(0, -0.08, -520);
ground.receiveShadow = true;
scene.add(ground);

const roadSegments = [];
const barrierSegments = [];
const roadDetails = [];
const gantries = [];
const buildings = [];
const poles = [];
const enemies = [];
const boosts = [];
const smokeParticles = [];
const showroomCars = [];
let showroomGroup;
let carAssetTemplate = null;
const carInstances = [];
window.__carAssetReady = false;
window.__carAssetStatus = 'loading';

const roadCycle = SEGMENT_COUNT * SEGMENT_LENGTH;
const tempVector = new THREE.Vector3();
const tempTarget = new THREE.Vector3();

function roadCenterAt(distance) {
  return (
    Math.sin(distance * 0.006) * 7.2 +
    Math.sin(distance * 0.0021 + 1.8) * 8.6 +
    Math.sin(distance * 0.013 + 0.5) * 1.8
  );
}

function roadAngleAt(distance) {
  return Math.atan2(roadCenterAt(distance + 14) - roadCenterAt(distance - 14), 28);
}

function repeatAhead(index, spacing, count, offset = 0) {
  const cycle = spacing * count;
  return (index * spacing + offset - (state.distance % cycle) + cycle) % cycle;
}

function roadPointAt(distance, laneOffset = 0) {
  const ahead = distance - state.distance;
  const angle = roadAngleAt(distance);
  return {
    x: roadCenterAt(distance) + Math.cos(angle) * laneOffset,
    y: 0,
    z: CAR_Z - ahead - Math.sin(angle) * laneOffset,
    angle,
  };
}

function random01(seed) {
  const value = Math.sin(seed * 127.1 + 311.7) * 43758.5453123;
  return value - Math.floor(value);
}

function choose(array, seed) {
  return array[Math.floor(random01(seed) * array.length) % array.length];
}

function makeRoadSurfaceGeometry(width, length) {
  const xSteps = 12;
  const zSteps = 8;
  const vertices = [];
  const uvs = [];
  const indices = [];

  for (let zIndex = 0; zIndex <= zSteps; zIndex += 1) {
    const z = -length / 2 + (zIndex / zSteps) * length;
    for (let xIndex = 0; xIndex <= xSteps; xIndex += 1) {
      const x = -width / 2 + (xIndex / xSteps) * width;
      const crown = (1 - Math.pow(Math.abs(x) / (width / 2), 1.7)) * 0.075;
      const ripple = Math.sin(z * 0.8 + x * 0.4) * 0.006;
      vertices.push(x, crown + ripple, z);
      uvs.push(xIndex / xSteps, zIndex / zSteps);
    }
  }

  const row = xSteps + 1;
  for (let zIndex = 0; zIndex < zSteps; zIndex += 1) {
    for (let xIndex = 0; xIndex < xSteps; xIndex += 1) {
      const a = zIndex * row + xIndex;
      const b = a + 1;
      const c = (zIndex + 1) * row + xIndex + 1;
      const d = (zIndex + 1) * row + xIndex;
      indices.push(a, d, b, b, d, c);
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

function createRoadSegment(index) {
  const group = new THREE.Group();
  const road = new THREE.Mesh(makeRoadSurfaceGeometry(ROAD_WIDTH, SEGMENT_LENGTH + 0.55), materials.road);
  road.receiveShadow = true;
  group.add(road);

  for (const x of [-ROAD_WIDTH / 2 - 1.05, ROAD_WIDTH / 2 + 1.05]) {
    const shoulder = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.08, SEGMENT_LENGTH + 0.55), materials.shoulder);
    shoulder.position.set(x, 0.035, 0);
    shoulder.receiveShadow = true;
    group.add(shoulder);
  }

  for (const x of [-ROAD_WIDTH / 2 - 3.0, ROAD_WIDTH / 2 + 3.0]) {
    const sidewalk = new THREE.Mesh(new THREE.BoxGeometry(2.9, 0.16, SEGMENT_LENGTH + 0.55), materials.sidewalk);
    sidewalk.position.set(x, 0.08, 0);
    sidewalk.receiveShadow = true;
    group.add(sidewalk);
  }

  for (const x of [-ROAD_WIDTH / 2 - 0.36, ROAD_WIDTH / 2 + 0.36]) {
    const curbMaterial = index % 2 === 0 ? materials.curbRed : materials.curbWhite;
    const curb = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.16, SEGMENT_LENGTH + 0.4), curbMaterial);
    curb.position.set(x, 0.16, 0);
    curb.receiveShadow = true;
    group.add(curb);

  }

  for (const x of [-ROAD_WIDTH / 2 + 0.95, ROAD_WIDTH / 2 - 0.95]) {
    const edgeLine = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.05, SEGMENT_LENGTH * 0.88), materials.lane);
    edgeLine.position.set(x, 0.16, 0);
    group.add(edgeLine);
  }

  for (const x of [-LANE_WIDTH, 0, LANE_WIDTH]) {
    for (const z of [-SEGMENT_LENGTH * 0.28, SEGMENT_LENGTH * 0.28]) {
      const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.07, SEGMENT_LENGTH * 0.24), materials.lane);
      stripe.position.set(x, 0.17, z);
      group.add(stripe);
    }
  }

  if (index % 5 === 0) {
    const patch = new THREE.Mesh(
      new THREE.BoxGeometry(3.2 + random01(index + 90) * 3.8, 0.028, 4.5 + random01(index + 91) * 5.2),
      materials.roadPatch
    );
    patch.position.set(choose([-7.8, -3.0, 2.8, 7.6], index + 92), 0.19, random01(index + 93) * 8 - 4);
    patch.rotation.y = random01(index + 94) * 0.16 - 0.08;
    group.add(patch);
  }

  group.userData.index = index;
  scene.add(group);
  roadSegments.push(group);
}

function createBarrierSegment(index) {
  for (const side of [-1, 1]) {
    const group = new THREE.Group();
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.36, BARRIER_SPACING * 0.68), materials.rail);
    rail.position.set(0, 0.64, 0);
    rail.castShadow = true;
    group.add(rail);

    const lowerRail = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.14, BARRIER_SPACING * 0.62), materials.chrome);
    lowerRail.position.set(side * 0.04, 0.34, 0);
    lowerRail.castShadow = true;
    group.add(lowerRail);

    for (const z of [-BARRIER_SPACING * 0.34, BARRIER_SPACING * 0.34]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.82, 0.14), materials.chrome);
      post.position.set(side * 0.02, 0.44, z);
      post.castShadow = true;
      group.add(post);
    }

    if (index % 3 === 0) {
      const reflector = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.16, 0.42), materials.reflector);
      reflector.position.set(side * -0.13, 0.74, 0);
      group.add(reflector);
    }

    group.userData = { index, side };
    scene.add(group);
    barrierSegments.push(group);
  }
}

function createRoadDetail(index) {
  const group = new THREE.Group();
  const kind = index % 3;

  if (kind === 0) {
    const material = materials.roadRubber.clone();
    material.opacity = 0.28 + random01(index + 4) * 0.2;
    for (const x of [-0.28, 0.28]) {
      const skid = new THREE.Mesh(new THREE.PlaneGeometry(0.22, 5.5 + random01(index + x) * 5.8), material);
      skid.rotation.x = -Math.PI / 2;
      skid.position.set(x, 0.04, random01(index + 9) * 2.4 - 1.2);
      group.add(skid);
    }
  } else if (kind === 1) {
    const patch = new THREE.Mesh(
      new THREE.BoxGeometry(2.5 + random01(index + 2) * 4.8, 0.025, 3.2 + random01(index + 3) * 6.5),
      materials.roadPatch
    );
    patch.position.y = 0.035;
    patch.rotation.y = random01(index + 12) * 0.18 - 0.09;
    group.add(patch);
  } else {
    for (const x of [-0.46, 0, 0.46]) {
      const groove = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.035, 6.8), materials.roadRubber.clone());
      groove.material.opacity = 0.18;
      groove.position.set(x, 0.045, 0);
      group.add(groove);
    }
  }

  group.userData = {
    index,
    spacing: 18,
    laneOffset: choose([-8.2, -5.5, -2.2, 1.9, 5.4, 8.3], index + 30),
    yaw: random01(index + 40) * 0.34 - 0.17,
    offset: random01(index + 44) * 90,
  };
  scene.add(group);
  roadDetails.push(group);
}

function createGantry(index) {
  const group = new THREE.Group();
  const span = ROAD_WIDTH + 9.6;
  const postMaterial = index % 2 === 0 ? materials.chrome : materials.rail;
  const labels = ['CITY LOOP', 'NITRO RUN', 'OLD TOWN', 'COAST ROAD', 'TUNNEL GATE', 'SKYLINE'];

  addBox(group, [0.38, 7.4, 0.38], [-span / 2, 3.7, 0], postMaterial);
  addBox(group, [0.38, 7.4, 0.38], [span / 2, 3.7, 0], postMaterial);
  addBox(group, [span, 0.34, 0.42], [0, 7.22, 0], postMaterial);

  const panel = createTextPanel(choose(labels, index + 61), 7.4, 1.2, '#11222e', '#e9f8ff');
  panel.position.set(0, 6.25, 0.28);
  group.add(panel);

  for (const x of [-span * 0.24, 0, span * 0.24]) {
    const lamp = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.12, 0.18), materials.lightStrip);
    lamp.position.set(x, 7.0, 0.34);
    group.add(lamp);
  }

  group.userData = {
    index,
    spacing: 138,
    offset: 72,
  };
  scene.add(group);
  gantries.push(group);
}

function makeBodyGeometry() {
  const sections = [
    { z: -3.15, w: 0.48, sideY: 0.42, crown: 0.5, belly: 0.22 },
    { z: -2.75, w: 1.06, sideY: 0.52, crown: 0.64, belly: 0.23 },
    { z: -2.15, w: 1.46, sideY: 0.64, crown: 0.82, belly: 0.24 },
    { z: -1.32, w: 1.62, sideY: 0.74, crown: 0.98, belly: 0.25 },
    { z: -0.28, w: 1.68, sideY: 0.74, crown: 1.02, belly: 0.25 },
    { z: 0.82, w: 1.62, sideY: 0.68, crown: 0.9, belly: 0.25 },
    { z: 1.72, w: 1.54, sideY: 0.62, crown: 0.78, belly: 0.24 },
    { z: 2.48, w: 1.18, sideY: 0.55, crown: 0.64, belly: 0.23 },
    { z: 3.08, w: 0.58, sideY: 0.46, crown: 0.52, belly: 0.22 },
  ];
  const cross = [-1, -0.78, -0.52, -0.24, 0, 0.24, 0.52, 0.78, 1];
  const vertices = [];
  const indices = [];

  for (const section of sections) {
    for (const t of cross) {
      const side = Math.abs(t);
      const x = t * section.w;
      const shoulderLift = (1 - Math.pow(side, 1.9)) * (section.crown - section.sideY);
      const y = section.sideY + shoulderLift - Math.pow(side, 8) * 0.03;
      vertices.push(x, y, section.z);
    }
  }

  const row = cross.length;
  for (let zIndex = 0; zIndex < sections.length - 1; zIndex += 1) {
    for (let xIndex = 0; xIndex < row - 1; xIndex += 1) {
      const a = zIndex * row + xIndex;
      const b = a + 1;
      const c = (zIndex + 1) * row + xIndex + 1;
      const d = (zIndex + 1) * row + xIndex;
      indices.push(a, b, d, b, c, d);
    }
  }

  const leftBottomStart = vertices.length / 3;
  for (const section of sections) vertices.push(-section.w * 0.96, section.belly, section.z);
  const rightBottomStart = vertices.length / 3;
  for (const section of sections) vertices.push(section.w * 0.96, section.belly, section.z);
  const centerBottomStart = vertices.length / 3;
  for (const section of sections) vertices.push(0, section.belly - 0.04, section.z);

  for (let zIndex = 0; zIndex < sections.length - 1; zIndex += 1) {
    const leftTopA = zIndex * row;
    const leftTopB = (zIndex + 1) * row;
    const leftBottomA = leftBottomStart + zIndex;
    const leftBottomB = leftBottomStart + zIndex + 1;
    indices.push(leftTopA, leftBottomB, leftBottomA, leftTopA, leftTopB, leftBottomB);

    const rightTopA = zIndex * row + row - 1;
    const rightTopB = (zIndex + 1) * row + row - 1;
    const rightBottomA = rightBottomStart + zIndex;
    const rightBottomB = rightBottomStart + zIndex + 1;
    indices.push(rightTopA, rightBottomA, rightBottomB, rightTopA, rightBottomB, rightTopB);

    const centerA = centerBottomStart + zIndex;
    const centerB = centerBottomStart + zIndex + 1;
    indices.push(leftBottomA, centerB, centerA, leftBottomA, leftBottomB, centerB);
    indices.push(centerA, centerB, rightBottomA, rightBottomA, centerB, rightBottomB);
  }

  for (const zIndex of [0, sections.length - 1]) {
    const topCenter = zIndex * row + Math.floor(row / 2);
    const bottomCenter = centerBottomStart + zIndex;
    for (let xIndex = 0; xIndex < row - 1; xIndex += 1) {
      const a = zIndex * row + xIndex;
      const b = zIndex * row + xIndex + 1;
      if (zIndex === 0) indices.push(topCenter, a, b);
      else indices.push(topCenter, b, a);
    }
    indices.push(bottomCenter, leftBottomStart + zIndex, zIndex * row);
    indices.push(bottomCenter, zIndex * row + row - 1, rightBottomStart + zIndex);
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

function makeCabinGeometry() {
  const stations = [
    { z: -1.05, w: 0.42, base: 0.84, h: 0.12 },
    { z: -0.58, w: 0.8, base: 0.94, h: 0.42 },
    { z: 0.02, w: 0.92, base: 0.98, h: 0.58 },
    { z: 0.62, w: 0.78, base: 0.94, h: 0.42 },
    { z: 1.03, w: 0.5, base: 0.84, h: 0.12 },
  ];
  const cross = [-1, -0.5, 0, 0.5, 1];
  const vertices = [];
  const indices = [];

  for (const station of stations) {
    for (const t of cross) {
      const side = Math.abs(t);
      const y = station.base + station.h * (1 - Math.pow(side, 1.85));
      vertices.push(t * station.w, y, station.z);
    }
  }

  const row = cross.length;
  for (let zIndex = 0; zIndex < stations.length - 1; zIndex += 1) {
    for (let xIndex = 0; xIndex < row - 1; xIndex += 1) {
      const a = zIndex * row + xIndex;
      const b = a + 1;
      const c = (zIndex + 1) * row + xIndex + 1;
      const d = (zIndex + 1) * row + xIndex;
      indices.push(a, b, d, b, c, d);
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

function castAndReceive(mesh) {
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

function addBox(group, size, position, material, rotation = [0, 0, 0], shadow = true) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(...size), material);
  mesh.position.set(...position);
  mesh.rotation.set(...rotation);
  if (shadow) castAndReceive(mesh);
  group.add(mesh);
  return mesh;
}

function makeContactShadowMaterial() {
  const textureCanvas = document.createElement('canvas');
  textureCanvas.width = 256;
  textureCanvas.height = 256;
  const context = textureCanvas.getContext('2d');
  const gradient = context.createRadialGradient(128, 128, 12, 128, 128, 124);
  gradient.addColorStop(0, 'rgba(0, 0, 0, 0.62)');
  gradient.addColorStop(0.48, 'rgba(0, 0, 0, 0.34)');
  gradient.addColorStop(0.78, 'rgba(0, 0, 0, 0.1)');
  gradient.addColorStop(1, 'rgba(0, 0, 0, 0)');
  context.fillStyle = gradient;
  context.fillRect(0, 0, textureCanvas.width, textureCanvas.height);

  const texture = new THREE.CanvasTexture(textureCanvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return new THREE.MeshBasicMaterial({
    map: texture,
    transparent: true,
    opacity: 0.34,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
  });
}

function createWheel(side, z) {
  const wheel = new THREE.Group();
  wheel.position.set(side * 1.05, 0.39, z);

  const tire = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.28, 48), materials.tire);
  tire.rotation.z = Math.PI / 2;
  castAndReceive(tire);
  wheel.add(tire);

  const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.31, 36), materials.rim);
  rim.rotation.z = Math.PI / 2;
  castAndReceive(rim);
  wheel.add(rim);

  const brake = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.32, 32), materials.brake);
  brake.rotation.z = Math.PI / 2;
  brake.position.x = side * 0.01;
  wheel.add(brake);

  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.02, 10, 34), materials.chrome);
  ring.rotation.y = Math.PI / 2;
  ring.position.x = side * 0.14;
  wheel.add(ring);

  for (let i = 0; i < 8; i += 1) {
    const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.034, 0.34), materials.rim);
    spoke.position.x = side * 0.15;
    spoke.rotation.x = (i * Math.PI) / 4;
    wheel.add(spoke);
  }

  return wheel;
}

function addBrandMasks(group, paintMaterial) {
  const hoodMask = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.02, 0.48), paintMaterial);
  hoodMask.position.set(0, 0.76, -2.12);
  hoodMask.rotation.x = -0.24;
  hoodMask.castShadow = true;
  group.add(hoodMask);

  const grilleMask = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.17, 0.045), materials.carbon);
  grilleMask.position.set(0, 0.46, -2.96);
  grilleMask.rotation.x = 0.03;
  group.add(grilleMask);

  const rearMask = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.12, 0.045), materials.carbon);
  rearMask.position.set(0, 0.58, 2.9);
  group.add(rearMask);
}

function normalizeCarAsset(root) {
  const wrapper = new THREE.Group();
  wrapper.add(root);
  root.updateMatrixWorld(true);

  let box = new THREE.Box3().setFromObject(root);
  let size = box.getSize(new THREE.Vector3());
  if (size.x > size.z) root.rotation.y = Math.PI / 2;

  root.updateMatrixWorld(true);
  box = new THREE.Box3().setFromObject(root);
  size = box.getSize(new THREE.Vector3());
  const scale = 5.55 / Math.max(size.x, size.z);
  root.scale.setScalar(scale);

  root.updateMatrixWorld(true);
  box = new THREE.Box3().setFromObject(root);
  const center = box.getCenter(new THREE.Vector3());
  root.position.x -= center.x;
  root.position.z -= center.z;
  root.position.y -= box.min.y - 0.03;
  return wrapper;
}

function attachAssetCar(group) {
  if (!carAssetTemplate || group.userData.assetModel) return;

  const model = carAssetTemplate.clone(true);
  const paintMaterial = group.userData.paintMaterial;
  const assetWheels = [];

  model.traverse((object) => {
    if (!object.isMesh) {
      if (/wheel/i.test(object.name)) assetWheels.push(object);
      return;
    }

    object.castShadow = true;
    object.receiveShadow = true;
    const name = object.name.toLowerCase();
    const materialName = object.material?.name?.toLowerCase() ?? '';
    object.material = object.material.clone();

    if (
      /(logo|badge|emblem|horse|license|plate|brand)/i.test(name) ||
      /(logo|badge|emblem|horse|license|plate|brand)/i.test(materialName) ||
      name === 'yellow_trim' ||
      name === 'blue' ||
      name === 'centre' ||
      name === 'steering_centre'
    ) {
      object.visible = false;
      return;
    }

    if (name.includes('body') || materialName.includes('body') || materialName.includes('ferrari')) object.material = paintMaterial;
    if (name.includes('glass')) object.material = materials.darkGlass;
    if (name.includes('rim')) object.material = materials.rim;
    if (name.includes('yellow_trim') || name.includes('trim') || name.includes('details')) object.material = materials.carbon;
  });

  const namedWheels = ['wheel_fl', 'wheel_fr', 'wheel_rl', 'wheel_rr']
    .map((name) => model.getObjectByName(name))
    .filter(Boolean);
  group.userData.wheels = [...group.userData.wheels, ...(namedWheels.length > 0 ? namedWheels : assetWheels)];
  group.userData.assetModel = model;
  group.userData.fallback.visible = false;
  group.add(model);
  window.__carAssetStatus = `attached:${carInstances.filter((car) => car.userData.assetModel).length + 1}`;
}

function paintAssetCar(group, paintMaterial) {
  const previous = group.userData.paintMaterial;
  group.userData.paintMaterial = paintMaterial;
  group.traverse((object) => {
    if (!object.isMesh || !object.material) return;
    const name = object.name.toLowerCase();
    const materialName = object.material.name?.toLowerCase() ?? '';
    if (object.material === previous || name.includes('body') || materialName.includes('body') || materialName.includes('ferrari')) {
      object.material = paintMaterial;
    }
  });
}

function applyCarSpec(group, spec) {
  if (!group || !spec) return;
  paintAssetCar(group, spec.material);
  if (group.userData.trailMaterial) group.userData.trailMaterial.color.setHex(spec.accent);
  if (group.userData.nameLabel) {
    group.userData.nameLabel.material.opacity = group.userData.garageIndex === state.selectedCarIndex ? 1 : 0.62;
  }
}

function loadCarAsset() {
  const loader = new GLTFLoader();
  const dracoLoader = new DRACOLoader();
  dracoLoader.setDecoderPath('/draco/');
  loader.setDRACOLoader(dracoLoader);
  loader.load(
    '/models/sports-car.glb',
    (gltf) => {
      carAssetTemplate = normalizeCarAsset(gltf.scene);
      carInstances.forEach(attachAssetCar);
      window.__carAssetReady = true;
      window.__carAssetStatus = `ready:${carInstances.filter((car) => car.userData.assetModel).length}`;
    },
    undefined,
    (error) => {
      window.__carAssetReady = true;
      window.__carAssetStatus = `error:${error?.message ?? 'unknown'}`;
    }
  );
}

function createCar(paint, isPlayer = false) {
  const group = new THREE.Group();
  const paintMaterial = paint instanceof THREE.Material ? paint : makePaintMaterial(paint);

  const body = castAndReceive(new THREE.Mesh(makeBodyGeometry(), paintMaterial));
  group.add(body);

  const cabin = castAndReceive(new THREE.Mesh(makeCabinGeometry(), materials.darkGlass));
  cabin.position.z = 0.04;
  group.add(cabin);

  addBox(group, [1.18, 0.026, 0.04], [0, 1.38, -0.82], materials.chrome, [-0.18, 0, 0]);
  addBox(group, [1.22, 0.026, 0.04], [0, 1.34, 0.86], materials.chrome, [0.16, 0, 0]);
  addBox(group, [0.026, 0.28, 0.88], [-0.78, 1.08, 0.1], materials.darkGlass, [0, 0, -0.18]);
  addBox(group, [0.026, 0.28, 0.88], [0.78, 1.08, 0.1], materials.darkGlass, [0, 0, 0.18]);

  addBox(group, [0.96, 0.035, 0.72], [0, 0.88, -1.58], materials.carbon, [-0.16, 0, 0]);
  addBox(group, [1.45, 0.22, 0.055], [0, 0.45, -3.12], materials.carbon);
  addBox(group, [2.65, 0.08, 0.22], [0, 0.25, -3.08], materials.carbon, [0.04, 0, 0]);
  addBox(group, [2.35, 0.08, 0.22], [0, 0.34, 3.02], materials.carbon, [-0.05, 0, 0]);
  addBox(group, [1.65, 0.16, 0.04], [0, 0.62, 3.09], materials.carbon);
  addBox(group, [2.28, 0.055, 0.16], [0, 1.05, 2.6], paintMaterial);
  addBox(group, [2.3, 0.045, 0.16], [0, 1.16, 2.82], materials.carbon, [0.03, 0, 0]);

  for (const side of [-1, 1]) {
    addBox(group, [0.18, 0.34, 1.3], [side * 1.42, 0.6, -1.55], paintMaterial, [0, 0, side * 0.04]);
    addBox(group, [0.2, 0.36, 1.24], [side * 1.42, 0.59, 1.45], paintMaterial, [0, 0, side * 0.04]);
    addBox(group, [0.09, 0.2, 1.08], [side * 1.51, 0.48, 0.15], materials.carbon, [0, 0, side * 0.06]);
    addBox(group, [0.05, 0.05, 0.22], [side * 1.24, 1.04, -0.84], materials.carbon);
    addBox(group, [0.16, 0.055, 0.11], [side * 1.36, 1.05, -0.93], paintMaterial, [0, 0.16 * side, 0]);

    for (const z of [-1.58, 1.48]) {
      const arch = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.026, 10, 36), materials.carbon);
      arch.position.set(side * 1.34, 0.42, z);
      arch.rotation.y = Math.PI / 2;
      arch.scale.y = 0.7;
      group.add(arch);
    }
  }

  const wheels = [];
  for (const side of [-1, 1]) {
    for (const z of [-1.55, 1.45]) {
      const wheel = createWheel(side, z);
      group.add(wheel);
      wheels.push(wheel);
    }
  }

  for (const x of [-0.56, 0.56]) {
    const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.05, 0.05), materials.headlight);
    lamp.position.set(x, 0.7, -3.12);
    lamp.rotation.z = x < 0 ? -0.18 : 0.18;
    lamp.rotation.y = x < 0 ? -0.1 : 0.1;
    group.add(lamp);

    const lowerLamp = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.016, 8, 22), materials.headlight);
    lowerLamp.position.set(x * 1.52, 0.47, -3.04);
    lowerLamp.rotation.x = Math.PI / 2;
    group.add(lowerLamp);

    const tail = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.06, 0.05), materials.tail);
    tail.position.set(x, 0.65, 3.08);
    tail.rotation.z = x < 0 ? 0.12 : -0.12;
    group.add(tail);
  }

  const underglowMaterial = makeContactShadowMaterial();
  underglowMaterial.opacity = isPlayer ? 0.34 : 0.24;
  const underglow = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 1.75), underglowMaterial);
  underglow.rotation.x = -Math.PI / 2;
  underglow.position.y = 0.025;
  underglow.position.z = 0.08;
  underglow.scale.z = 2.4;
  group.add(underglow);

  const trailMaterial = new THREE.MeshBasicMaterial({
    color: isPlayer ? 0x1ad9ff : 0xff335f,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const trail = new THREE.Mesh(new THREE.ConeGeometry(0.34, 4.2, 4, 1, true), trailMaterial);
  trail.rotation.x = Math.PI / 2;
  trail.position.set(0, 0.34, 3.75);
  trail.scale.x = 0.38;
  group.add(trail);

  const fallback = new THREE.Group();
  for (const child of [...group.children]) {
    if (child !== trail && child !== underglow) fallback.add(child);
  }
  group.add(fallback);
  addBrandMasks(group, paintMaterial);

  group.userData = { wheels, trail, trailMaterial, underglowMaterial, paintMaterial, fallback };
  carInstances.push(group);
  attachAssetCar(group);
  return group;
}

function makeVehicleMaterial(color, emissive = 0x000000, roughness = 0.48, metalness = 0.25) {
  return new THREE.MeshStandardMaterial({
    color,
    roughness,
    metalness,
    emissive,
    emissiveIntensity: emissive === 0x000000 ? 0 : 0.28,
  });
}

function createTrafficWheel(side, z, radius = 0.34, width = 0.24) {
  const wheel = new THREE.Group();
  wheel.position.set(side, radius, z);

  const tire = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, width, 32), materials.tire);
  tire.rotation.z = Math.PI / 2;
  castAndReceive(tire);
  wheel.add(tire);

  const rim = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.58, radius * 0.58, width + 0.035, 24), materials.chrome);
  rim.rotation.z = Math.PI / 2;
  wheel.add(rim);
  return wheel;
}

function addTrafficLights(group, width, length, height, accentMaterial) {
  for (const x of [-width * 0.28, width * 0.28]) {
    addBox(group, [0.28, 0.09, 0.045], [x, height * 0.46, -length / 2 - 0.03], materials.headlight, [0, 0, 0], false);
    addBox(group, [0.24, 0.08, 0.045], [x, height * 0.43, length / 2 + 0.03], materials.tail, [0, 0, 0], false);
  }
  addBox(group, [width * 0.64, 0.04, 0.04], [0, height + 0.05, -length * 0.12], accentMaterial, [0, 0, 0], false);
}

function createTrafficVehicle(spec, index) {
  const group = new THREE.Group();
  const bodyMaterial = makeVehicleMaterial(spec.body, spec.kind === 'police' ? 0x07142f : 0x000000);
  const accentMaterial = makeVehicleMaterial(spec.accent, spec.accent, 0.32, 0.42);
  const glassMaterial = new THREE.MeshPhysicalMaterial({
    color: 0x0d2333,
    roughness: 0.08,
    metalness: 0.02,
    transparent: true,
    opacity: 0.72,
    clearcoat: 0.8,
  });
  const { width, length, height } = spec;

  if (spec.kind === 'bike') {
    const frame = addBox(group, [0.28, 0.22, length * 0.58], [0, 0.64, 0], bodyMaterial, [0.04, 0, 0]);
    frame.rotation.x = -0.08;
    addBox(group, [0.62, 0.18, 0.38], [0, 0.82, -0.44], accentMaterial, [0.12, 0, 0]);
    addBox(group, [0.36, 0.28, 0.34], [0, 0.9, 0.46], materials.darkGlass, [-0.18, 0, 0]);
    addBox(group, [0.78, 0.06, 0.12], [0, 1.08, -1.18], materials.chrome, [0, 0, 0]);
    for (const z of [-length * 0.38, length * 0.38]) {
      const wheel = createTrafficWheel(0, z, 0.43, 0.16);
      wheel.rotation.y = Math.PI / 2;
      group.add(wheel);
      group.userData.wheels = [...(group.userData.wheels ?? []), wheel];
    }
  } else if (spec.kind === 'truck') {
    addBox(group, [width, height * 0.82, length * 0.54], [0, height * 0.48, length * 0.12], makeVehicleMaterial(0xb9c3ce, 0x000000, 0.56, 0.18));
    addBox(group, [width * 0.92, height * 0.56, length * 0.28], [0, height * 0.38, -length * 0.35], bodyMaterial);
    addBox(group, [width * 0.74, height * 0.22, 0.06], [0, height * 0.58, -length / 2 - 0.02], glassMaterial, [0, 0, 0], false);
    addBox(group, [width * 0.46, 0.12, length * 0.48], [0, height * 0.92, length * 0.12], accentMaterial, [0, 0, 0], false);
  } else {
    addBox(group, [width, height * 0.58, length * 0.88], [0, height * 0.34, 0], bodyMaterial);
    addBox(group, [width * 0.78, height * 0.36, length * 0.46], [0, height * 0.79, -length * 0.08], spec.kind === 'bus' || spec.kind === 'van' || spec.kind === 'ambulance' ? bodyMaterial : glassMaterial);
    addBox(group, [width * 0.72, height * 0.18, 0.055], [0, height * 0.72, -length / 2 - 0.02], glassMaterial, [0, 0, 0], false);
    addBox(group, [width * 0.64, height * 0.12, 0.055], [0, height * 0.66, length / 2 + 0.02], materials.darkGlass, [0, 0, 0], false);
  }

  if (spec.kind === 'bus') {
    for (let i = 0; i < 5; i += 1) {
      addBox(group, [width * 0.34, height * 0.22, 0.045], [-width * 0.51, height * 0.74, -length * 0.32 + i * length * 0.16], materials.darkGlass, [0, 0, 0], false);
      addBox(group, [width * 0.34, height * 0.22, 0.045], [width * 0.51, height * 0.74, -length * 0.32 + i * length * 0.16], materials.darkGlass, [0, 0, 0], false);
    }
    addBox(group, [width * 0.92, 0.1, length * 0.84], [0, height + 0.05, 0], accentMaterial, [0, 0, 0], false);
  }

  if (spec.kind === 'ambulance') {
    addBox(group, [width * 0.88, 0.07, length * 0.52], [0, height * 0.62, 0.16], accentMaterial, [0, 0, 0], false);
    addBox(group, [0.16, 0.1, 0.86], [0, height * 0.88, -length * 0.02], accentMaterial, [0, 0, 0], false);
    addBox(group, [0.62, 0.1, 0.16], [0, height * 0.88, -length * 0.02], accentMaterial, [0, 0, 0], false);
  }

  if (spec.kind === 'police') {
    addBox(group, [width * 0.92, 0.1, length * 0.08], [0, height * 0.62, 0.52], makeVehicleMaterial(0x101820), [0, 0, 0], false);
    addBox(group, [0.42, 0.13, 0.36], [-0.24, height + 0.13, -0.18], makeVehicleMaterial(0xff315b, 0xff315b), [0, 0, 0], false);
    addBox(group, [0.42, 0.13, 0.36], [0.24, height + 0.13, -0.18], makeVehicleMaterial(0x1b4dff, 0x1b4dff), [0, 0, 0], false);
  }

  if (spec.kind === 'taxi') {
    addBox(group, [0.9, 0.16, 0.46], [0, height + 0.12, -0.08], makeVehicleMaterial(0x101820, 0xffd33f), [0, 0, 0], false);
  }

  if (spec.kind !== 'bike') {
    const wheelZs = spec.kind === 'bus' || spec.kind === 'truck' ? [-length * 0.34, length * 0.3] : [-length * 0.34, length * 0.31];
    const wheels = [];
    for (const side of [-1, 1]) {
      for (const z of wheelZs) {
        const wheel = createTrafficWheel(side * (width / 2 + 0.02), z, spec.kind === 'bus' || spec.kind === 'truck' ? 0.43 : 0.34, 0.25);
        group.add(wheel);
        wheels.push(wheel);
      }
    }
    group.userData.wheels = wheels;
  }

  addTrafficLights(group, width, length, Math.max(height, 1.2), accentMaterial);

  const underglowMaterial = makeContactShadowMaterial();
  underglowMaterial.opacity = spec.kind === 'bike' ? 0.18 : 0.28;
  const underglow = new THREE.Mesh(new THREE.PlaneGeometry(width * 1.2, length * 0.72), underglowMaterial);
  underglow.rotation.x = -Math.PI / 2;
  underglow.position.y = 0.02;
  underglow.position.z = 0.08;
  group.add(underglow);

  const trailMaterial = new THREE.MeshBasicMaterial({
    color: spec.accent,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const trail = new THREE.Mesh(new THREE.ConeGeometry(width * 0.16, length * 0.54, 4, 1, true), trailMaterial);
  trail.rotation.x = Math.PI / 2;
  trail.position.set(0, Math.max(0.34, height * 0.18), length * 0.58);
  trail.scale.x = 0.42;
  group.add(trail);

  group.userData = {
    ...group.userData,
    trail,
    trailMaterial,
    underglowMaterial,
    collisionWidth: spec.collisionWidth,
    collisionLength: spec.collisionLength,
    speedRange: spec.speedRange,
    trafficName: spec.name,
    trafficKind: spec.kind,
  };
  return group;
}

function makeTextTexture(text, background = '#17232d', foreground = '#e9f8ff') {
  const textureCanvas = document.createElement('canvas');
  textureCanvas.width = 1024;
  textureCanvas.height = 256;
  const context = textureCanvas.getContext('2d');
  context.fillStyle = background;
  context.fillRect(0, 0, textureCanvas.width, textureCanvas.height);
  context.strokeStyle = 'rgba(120, 236, 255, 0.45)';
  context.lineWidth = 18;
  context.strokeRect(20, 20, textureCanvas.width - 40, textureCanvas.height - 40);
  context.fillStyle = foreground;
  context.font = '900 112px Arial, sans-serif';
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  context.fillText(text, textureCanvas.width / 2, textureCanvas.height / 2 + 4);

  const texture = new THREE.CanvasTexture(textureCanvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

function createTextPanel(text, width, height, background, foreground) {
  const material = new THREE.MeshBasicMaterial({
    map: makeTextTexture(text, background, foreground),
    transparent: true,
  });
  return new THREE.Mesh(new THREE.PlaneGeometry(width, height), material);
}

function createShowroom() {
  const group = new THREE.Group();

  const floor = new THREE.Mesh(new THREE.BoxGeometry(62, 0.12, 42), materials.showroomFloor);
  floor.position.set(0, -0.06, -11);
  floor.receiveShadow = true;
  group.add(floor);

  for (let i = -5; i <= 5; i += 1) {
    addBox(group, [0.045, 0.025, 39], [i * 5.2, 0.035, -11], materials.lightStrip, [0, 0, 0], false);
  }
  for (let i = 0; i < 7; i += 1) {
    const crack = addBox(group, [8 + random01(i + 2) * 8, 0.03, 0.035], [-22 + i * 7.2, 0.055, -3 - random01(i) * 18], materials.carbon, [0, random01(i + 9) * 0.7 - 0.35, 0], false);
    crack.material = materials.carbon;
  }

  const backWall = new THREE.Mesh(new THREE.BoxGeometry(62, 16, 0.6), materials.showroomWall);
  backWall.position.set(0, 7.9, -31.5);
  backWall.receiveShadow = true;
  group.add(backWall);

  const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.6, 15, 42), materials.showroomWall);
  leftWall.position.set(-31, 7.5, -11);
  leftWall.receiveShadow = true;
  group.add(leftWall);

  const rightWall = leftWall.clone();
  rightWall.position.x = 31;
  group.add(rightWall);

  const glassRoofMaterial = new THREE.MeshPhysicalMaterial({
    color: 0x58e8ff,
    roughness: 0.04,
    metalness: 0,
    transparent: true,
    opacity: 0.24,
    transmission: 0.18,
    clearcoat: 1,
    clearcoatRoughness: 0.04,
  });
  for (let i = 0; i < 9; i += 1) {
    const roofPanel = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.08, 14.5), glassRoofMaterial);
    roofPanel.position.set(-22.4 + i * 5.6, 14.45, -16);
    roofPanel.rotation.z = (i - 4) * 0.018;
    group.add(roofPanel);

    addBox(group, [0.12, 0.22, 15.2], [-25.2 + i * 5.6, 14.28, -16], materials.chrome, [0, 0, 0], false);
  }

  const fanMaterial = new THREE.MeshStandardMaterial({ color: 0x56626e, roughness: 0.24, metalness: 0.74 });
  const fanGlow = new THREE.MeshBasicMaterial({ color: 0xb7f5ff, transparent: true, opacity: 0.22, blending: THREE.AdditiveBlending });
  const fan = new THREE.Group();
  fan.position.set(-24.8, 5.4, -19.8);
  const fanRing = new THREE.Mesh(new THREE.TorusGeometry(3.9, 0.18, 16, 72), fanMaterial);
  fan.add(fanRing);
  const fanInner = new THREE.Mesh(new THREE.TorusGeometry(2.5, 0.08, 12, 56), fanMaterial);
  fan.add(fanInner);
  for (let i = 0; i < 10; i += 1) {
    const angle = (i * Math.PI) / 5;
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.16, 2.45, 0.08), fanMaterial);
    blade.position.set(Math.sin(angle) * 1.18, Math.cos(angle) * 1.18, 0);
    blade.rotation.z = -angle;
    fan.add(blade);
  }
  const fanWash = new THREE.Mesh(new THREE.CircleGeometry(3.45, 64), fanGlow);
  fanWash.position.z = 0.06;
  fan.add(fanWash);
  group.add(fan);
  group.userData.fan = fan;

  for (let i = 0; i < 5; i += 1) {
    const beam = new THREE.Mesh(
      new THREE.CylinderGeometry(0.18, 1.2, 11, 24, 1, true),
      new THREE.MeshBasicMaterial({ color: 0x70e8ff, transparent: true, opacity: 0.07, depthWrite: false, blending: THREE.AdditiveBlending })
    );
    beam.position.set(-12 + i * 6, 8.2, -12.5 - random01(i + 88) * 7);
    beam.rotation.x = 0.18 + random01(i + 91) * 0.22;
    group.add(beam);
  }

  for (let i = 0; i < 9; i += 1) {
    const x = -24 + i * 6;
    addBox(group, [0.24, 13, 0.24], [x, 6.3, -30.9], materials.chrome);
    addBox(group, [3.6, 0.12, 0.18], [x, 12.1, -13.5], materials.lightStrip, [0.35, 0, 0], false);
    addBox(group, [3.6, 0.12, 0.18], [x, 12.3, -22.5], materials.lightStrip, [-0.35, 0, 0], false);
  }

  const titlePanel = createTextPanel('NEON SPRINT', 13, 3.25, '#142936', '#e9f8ff');
  titlePanel.position.set(-10.8, 8.5, -31.15);
  group.add(titlePanel);

  const specPanel = createTextPanel('TURBO CLASS', 8.2, 2.1, '#361445', '#f1dcff');
  specPanel.position.set(12.7, 6.2, -31.1);
  group.add(specPanel);

  const blimpMaterial = new THREE.MeshPhysicalMaterial({
    color: 0x146c88,
    roughness: 0.26,
    metalness: 0.22,
    clearcoat: 0.7,
    clearcoatRoughness: 0.08,
    emissive: 0x04202a,
    emissiveIntensity: 0.5,
  });
  const blimp = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 24), blimpMaterial);
  blimp.scale.set(9.8, 2.45, 2.15);
  blimp.position.set(7.6, 11.3, -22.6);
  blimp.rotation.z = -0.16;
  group.add(blimp);

  const blimpText = createTextPanel('SPRINT', 5.6, 1.3, 'rgba(0,0,0,0)', '#ecfbff');
  blimpText.position.set(6.5, 11.18, -20.35);
  blimpText.rotation.set(-0.05, 0.24, -0.16);
  group.add(blimpText);

  GARAGE_CARS.forEach((item, index) => {
    const car = createCar(item.material, index === 0);
    car.position.set(item.x, 0, item.z);
    car.rotation.y = item.yaw;
    car.scale.setScalar(item.scale);
    car.userData.showroomYaw = item.yaw;
    car.userData.baseScale = item.scale;
    car.userData.garageIndex = index;

    const nameLabel = createTextPanel(item.name.toUpperCase(), 3.6, 0.72, 'rgba(4, 9, 14, 0.72)', '#e9f8ff');
    nameLabel.position.set(item.x, 0.24, item.z + 3.15);
    nameLabel.rotation.set(-Math.PI / 2, 0, item.yaw + Math.PI);
    nameLabel.material.opacity = index === state.selectedCarIndex ? 1 : 0.62;
    group.add(nameLabel);
    car.userData.nameLabel = nameLabel;

    group.add(car);
    showroomCars.push(car);
  });

  const keyTarget = new THREE.Object3D();
  keyTarget.position.set(0, 0.7, -8);
  group.add(keyTarget);

  const coolSpot = new THREE.SpotLight(0x8ceeff, 25, 46, Math.PI / 5, 0.48, 1.2);
  coolSpot.position.set(-8, 13, 2);
  coolSpot.target = keyTarget;
  coolSpot.castShadow = true;
  coolSpot.shadow.mapSize.set(1024, 1024);
  group.add(coolSpot);
  group.add(coolSpot.target);

  const warmSpot = new THREE.SpotLight(0xff6f87, 15, 38, Math.PI / 6, 0.55, 1.4);
  warmSpot.position.set(9, 10, 0);
  warmSpot.target = keyTarget;
  group.add(warmSpot);

  scene.add(group);
  return group;
}

function garageStatsText(spec) {
  return `Hiz ${spec.stats.speed} · Nitro ${spec.stats.nitro} · Yol Tutus ${spec.stats.handling}`;
}

function renderGarageUI() {
  const selected = GARAGE_CARS[state.selectedCarIndex];
  garageClass.textContent = selected.className;
  garageName.textContent = selected.name;
  garageStats.textContent = garageStatsText(selected);

  garageChips.replaceChildren();
  GARAGE_CARS.forEach((car, index) => {
    const chip = document.createElement('button');
    chip.type = 'button';
    chip.className = 'garageDock__chip';
    chip.classList.toggle('is-active', index === state.selectedCarIndex);
    chip.style.setProperty('--accent', `#${car.accent.toString(16).padStart(6, '0')}`);
    chip.innerHTML = `<span>${car.className}</span><strong>${car.name}</strong>`;
    chip.addEventListener('click', () => selectGarageCar(index));
    garageChips.append(chip);
  });
}

function selectGarageCar(index) {
  state.selectedCarIndex = (index + GARAGE_CARS.length) % GARAGE_CARS.length;
  const selected = GARAGE_CARS[state.selectedCarIndex];
  applyCarSpec(playerCar, selected);
  showroomCars.forEach((car, carIndex) => {
    applyCarSpec(car, GARAGE_CARS[carIndex]);
    if (car.userData.nameLabel) {
      car.userData.nameLabel.material.opacity = carIndex === state.selectedCarIndex ? 1 : 0.48;
    }
  });
  renderGarageUI();
}

function createBuilding(index) {
  const side = index % 2 === 0 ? -1 : 1;
  const width = 6 + random01(index + 3) * 10;
  const depth = 7 + random01(index + 9) * 12;
  const height = 12 + random01(index + 15) * 50;
  const palette = [0x16212a, 0x1b2c37, 0x2b2028, 0x2f3229, 0x202735, 0x342931];
  const material = new THREE.MeshStandardMaterial({
    color: choose(palette, index + 21),
    roughness: 0.72,
    metalness: 0.12,
    emissive: choose([0x03111c, 0x16040a, 0x101205], index + 4),
    emissiveIntensity: 0.34,
  });
  const group = new THREE.Group();
  const block = new THREE.Mesh(new THREE.BoxGeometry(width, height, depth), material);
  block.position.y = height / 2 - 0.05;
  block.receiveShadow = true;
  group.add(block);

  const baseMaterial = new THREE.MeshStandardMaterial({
    color: choose([0x3a4651, 0x37404a, 0x463b3f], index + 11),
    roughness: 0.5,
    metalness: 0.12,
  });
  addBox(group, [width * 1.08, Math.min(2.4, height * 0.18), depth + 0.5], [0, 1.05, 0], baseMaterial);

  const windowMaterial = new THREE.MeshStandardMaterial({
    color: 0xd8f4ff,
    roughness: 0.38,
    metalness: 0.2,
    emissive: choose([0x0d3550, 0x342014, 0x112812], index + 17),
    emissiveIntensity: 1.15,
  });
  const rows = Math.min(7, Math.max(2, Math.floor(height / 7)));
  const cols = Math.min(5, Math.max(2, Math.floor(width / 2.6)));
  for (let row = 0; row < rows; row += 1) {
    for (let col = 0; col < cols; col += 1) {
      if (random01(index * 80 + row * 11 + col) < 0.34) continue;
      const window = new THREE.Mesh(new THREE.BoxGeometry(width / (cols * 1.9), 0.38, 0.08), windowMaterial);
      window.position.set(
        -width * 0.34 + (cols === 1 ? 0 : (col / (cols - 1)) * width * 0.68),
        2.2 + row * Math.max(1.05, height / (rows + 1)),
        -depth / 2 - 0.07
      );
      group.add(window);
    }
  }

  const awningColor = choose([0xff345b, 0x25d6ff, 0xffd36e, 0x52f27d], index + 31);
  const awningMaterial = new THREE.MeshStandardMaterial({
    color: awningColor,
    emissive: awningColor,
    emissiveIntensity: 0.55,
    roughness: 0.32,
    metalness: 0.16,
  });
  addBox(group, [width * 0.84, 0.14, 0.9], [0, 2.52, -depth / 2 - 0.42], awningMaterial, [0.12, 0, 0], false);

  const balconyMaterial = new THREE.MeshStandardMaterial({ color: 0xa9b7c5, roughness: 0.28, metalness: 0.66 });
  const balconyRows = Math.min(4, Math.max(1, Math.floor(height / 12)));
  for (let row = 0; row < balconyRows; row += 1) {
    if (random01(index + row * 13) < 0.28) continue;
    const y = 5.2 + row * Math.max(2.8, height / (balconyRows + 2));
    addBox(group, [width * 0.55, 0.08, 0.72], [0, y, -depth / 2 - 0.36], balconyMaterial, [0, 0, 0], false);
    addBox(group, [width * 0.55, 0.08, 0.08], [0, y + 0.36, -depth / 2 - 0.72], balconyMaterial, [0, 0, 0], false);
  }

  const signColor = choose([0x25d6ff, 0xff345b, 0xffd36e, 0x52f27d], index + 8);
  const sign = new THREE.Mesh(
    new THREE.BoxGeometry(width * 0.62, Math.max(0.42, height * 0.06), 0.16),
    new THREE.MeshStandardMaterial({ color: signColor, emissive: signColor, emissiveIntensity: 1.9 })
  );
  sign.position.set(0, height * 0.58, -depth / 2 - 0.09);
  group.add(sign);

  group.userData = {
    index,
    side,
    spacing: 26 + random01(index + 41) * 15,
    lateral: ROAD_WIDTH / 2 + 4.8 + random01(index + 32) * 9 + width / 2,
  };
  scene.add(group);
  buildings.push(group);
}

function createPole(index) {
  const group = new THREE.Group();
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 4.6, 10), materials.chrome);
  pole.position.y = 2.25;
  group.add(pole);

  const lamp = new THREE.Mesh(
    new THREE.BoxGeometry(0.5, 0.24, 1.25),
    new THREE.MeshStandardMaterial({ color: 0x8eefff, emissive: 0x22d0ff, emissiveIntensity: 1.8 })
  );
  lamp.position.set(0, 4.62, -0.42);
  group.add(lamp);

  group.userData = {
    index,
    side: index % 2 === 0 ? -1 : 1,
    lateral: ROAD_WIDTH / 2 + 2.15,
  };
  scene.add(group);
  poles.push(group);
}

function createSmokeParticle(index) {
  const material = new THREE.MeshBasicMaterial({
    color: 0xb6c5ce,
    transparent: true,
    opacity: 0,
    depthWrite: false,
  });
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 8), material);
  mesh.visible = false;
  mesh.userData = { life: 0, velocity: new THREE.Vector3(), material, index };
  scene.add(mesh);
  smokeParticles.push(mesh);
}

function createBoost(index) {
  const group = new THREE.Group();
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.82, 0.12, 12, 28), materials.boost);
  ring.rotation.x = Math.PI / 2;
  group.add(ring);
  const core = new THREE.Mesh(new THREE.SphereGeometry(0.25, 16, 12), materials.boost);
  group.add(core);
  group.userData = { index, ahead: 120 + index * 72, laneOffset: choose(laneOffsets, index + 100), active: true };
  scene.add(group);
  boosts.push(group);
}

function createEnemy(index) {
  const spec = TRAFFIC_SPECS[index % TRAFFIC_SPECS.length];
  const enemy =
    spec.kind === 'sport'
      ? createCar(makePaintMaterial(spec.body, 0x200207))
      : createTrafficVehicle(spec, index);
  enemy.scale.setScalar(spec.kind === 'bike' ? 1.02 : 0.96 + random01(index + 12) * 0.08);
  enemy.userData.index = index;
  enemy.userData.ahead = 0;
  enemy.userData.laneOffset = 0;
  enemy.userData.speed = 0;
  enemy.userData.passed = false;
  enemy.userData.trafficName = spec.name;
  enemy.userData.trafficKind = spec.kind;
  enemy.userData.speedRange = spec.speedRange;
  enemy.userData.collisionWidth = spec.collisionWidth;
  enemy.userData.collisionLength = spec.collisionLength;
  scene.add(enemy);
  enemies.push(enemy);
  spawnEnemy(enemy, 46 + index * 25);
}

function spawnEnemy(enemy, minAhead = 140) {
  const index = enemy.userData.index;
  const speedRange = enemy.userData.speedRange ?? [22, 41];
  const spread = minAhead < 150 ? 85 : 360;
  enemy.userData.ahead = minAhead + random01(index + state.distance * 0.017) * spread;
  enemy.userData.laneOffset = choose(laneOffsets, index + state.distance * 0.011 + 6);
  enemy.userData.speed = speedRange[0] + random01(index + state.distance * 0.019 + 44) * (speedRange[1] - speedRange[0]);
  enemy.userData.passed = false;
}

function resetBoost(boost) {
  boost.userData.ahead = 220 + random01(boost.userData.index + state.distance * 0.012) * 720;
  boost.userData.laneOffset = choose(laneOffsets, boost.userData.index + state.distance * 0.018 + 30);
  boost.userData.active = true;
  boost.visible = true;
}

function resetGame() {
  state.distance = 0;
  state.speed = 37;
  state.localX = 0;
  state.lateralVelocity = 0;
  state.nitro = 72;
  state.health = MAX_HEALTH;
  state.score = 0;
  state.multiplier = 1;
  state.streakTimer = 0;
  state.shake = 0;
  state.wallCooldown = 0;
  state.gameOver = false;
  state.paused = false;
  enemies.forEach((enemy, index) => spawnEnemy(enemy, 46 + index * 25));
  boosts.forEach((boost) => resetBoost(boost));
}

for (let i = 0; i < SEGMENT_COUNT; i += 1) createRoadSegment(i);
for (let i = 0; i < BARRIER_COUNT; i += 1) createBarrierSegment(i);
for (let i = 0; i < ROAD_DETAIL_COUNT; i += 1) createRoadDetail(i);
for (let i = 0; i < GANTRY_COUNT; i += 1) createGantry(i);
for (let i = 0; i < BUILDING_COUNT; i += 1) createBuilding(i);
for (let i = 0; i < POLE_COUNT; i += 1) createPole(i);
for (let i = 0; i < 42; i += 1) createSmokeParticle(i);
for (let i = 0; i < BOOST_COUNT; i += 1) createBoost(i);
for (let i = 0; i < ENEMY_COUNT; i += 1) createEnemy(i);

const playerCar = createCar(GARAGE_CARS[state.selectedCarIndex].material, true);
scene.add(playerCar);
showroomGroup = createShowroom();
selectGarageCar(state.selectedCarIndex);
loadCarAsset();

function isPlaying() {
  return state.started && !state.paused && !state.gameOver;
}

function showMenu(mode) {
  menu.classList.remove('is-hidden');
  restartButton.style.display = mode === 'start' ? 'none' : '';
  startButton.textContent = mode === 'pause' ? 'Devam' : 'Basla';
  if (mode === 'gameover') {
    menuEyebrow.textContent = 'YARIS BITTI';
    menuTitle.textContent = 'SONUC';
    menuScore.textContent = `${Math.round(state.score).toLocaleString('tr-TR')} puan`;
    startButton.textContent = 'Tekrar';
  } else if (mode === 'pause') {
    menuEyebrow.textContent = 'DURAKLATILDI';
    menuTitle.textContent = 'NEON SPRINT 3D';
    menuScore.textContent = `${Math.round(state.score).toLocaleString('tr-TR')} puan`;
  } else {
    menuEyebrow.textContent = 'SHOWROOM';
    menuTitle.textContent = 'NEON SPRINT 3D';
    menuScore.textContent = '';
  }
}

function hideMenu() {
  menu.classList.add('is-hidden');
}

function startOrResume() {
  applyCarSpec(playerCar, GARAGE_CARS[state.selectedCarIndex]);
  if (!state.started || state.gameOver) {
    resetGame();
    state.started = true;
  }
  state.paused = false;
  hideMenu();
}

function setGameOver() {
  state.gameOver = true;
  state.speed *= 0.32;
  showMenu('gameover');
}

function registerHit(amount, recoil = 1) {
  if (state.wallCooldown > 0) return;
  state.health = Math.max(0, state.health - amount);
  state.speed = Math.max(18, state.speed * 0.62);
  state.lateralVelocity *= -0.55;
  state.localX = THREE.MathUtils.clamp(state.localX + recoil, -ROAD_WIDTH / 2 + 2.1, ROAD_WIDTH / 2 - 2.1);
  state.multiplier = 1;
  state.streakTimer = 0;
  state.shake = 0.6;
  state.wallCooldown = 0.32;
  if (state.health <= 0) setGameOver();
}

function triggerNearMiss(enemy) {
  enemy.userData.passed = true;
  state.nitro = Math.min(MAX_NITRO, state.nitro + 17);
  state.multiplier = Math.min(5, state.multiplier + 0.35);
  state.streakTimer = 4.8;
  state.score += 450 * state.multiplier;
}

function updatePhysics(dt) {
  const steer = Number(input.right) - Number(input.left);
  const nitroActive = input.nitro && state.nitro > 0 && state.speed > 28 && !input.brake;
  const driftActive = Math.abs(steer) > 0.1 && (input.brake || nitroActive) && state.speed > 34;
  const maxSpeed = nitroActive ? 112 : 86;
  const baseTarget = input.accelerate ? maxSpeed : 54;
  const targetSpeed = input.brake ? 30 : baseTarget;
  const response = input.brake ? 3.9 : 1.22;

  state.speed += (targetSpeed - state.speed) * response * dt;
  if (nitroActive) {
    state.speed += 24 * dt;
    state.nitro = Math.max(0, state.nitro - 27 * dt);
  } else {
    const recharge = driftActive ? 14 : 4.2;
    state.nitro = Math.min(MAX_NITRO, state.nitro + recharge * dt);
  }

  state.speed = THREE.MathUtils.clamp(state.speed, 0, maxSpeed + 13);

  const curvePull = roadCenterAt(state.distance + 24) - roadCenterAt(state.distance);
  const grip = driftActive ? 1.55 : 3.2;
  state.lateralVelocity += steer * (23 + state.speed * 0.24) * dt;
  state.lateralVelocity -= curvePull * 0.24 * dt;
  state.lateralVelocity *= Math.exp(-grip * dt);
  state.localX += state.lateralVelocity * dt + steer * state.speed * 0.018 * dt;

  const roadLimit = ROAD_WIDTH / 2 - 2.1;
  if (state.localX < -roadLimit || state.localX > roadLimit) {
    const side = Math.sign(state.localX);
    state.localX = THREE.MathUtils.clamp(state.localX, -roadLimit, roadLimit);
    state.lateralVelocity *= -0.35;
    registerHit(5, -side * 0.95);
  }

  state.distance += state.speed * dt;
  state.score += state.speed * dt * (1.3 + state.multiplier * 0.32);
  state.wallCooldown = Math.max(0, state.wallCooldown - dt);
  state.streakTimer = Math.max(0, state.streakTimer - dt);
  if (state.streakTimer <= 0) state.multiplier = THREE.MathUtils.lerp(state.multiplier, 1, 2.2 * dt);

  if (driftActive) {
    state.score += 58 * dt * state.multiplier;
    spawnSmoke(dt, steer);
  }
}

function spawnSmoke(dt, steer) {
  if (Math.random() > dt * 20) return;
  const particle = smokeParticles.find((item) => !item.visible);
  if (!particle) return;
  particle.visible = true;
  particle.userData.life = 0.9;
  particle.userData.material.opacity = 0.26;
  particle.scale.setScalar(0.42);
  const side = steer === 0 ? (Math.random() > 0.5 ? 1 : -1) : -Math.sign(steer);
  particle.position.copy(playerCar.position);
  particle.position.x += side * 1.05;
  particle.position.y = 0.25;
  particle.position.z += 1.55;
  particle.userData.velocity.set(side * (0.5 + Math.random()), 0.5 + Math.random() * 0.6, 2.7 + Math.random() * 2.2);
}

function updateSmoke(dt) {
  for (const particle of smokeParticles) {
    if (!particle.visible) continue;
    particle.userData.life -= dt;
    particle.position.addScaledVector(particle.userData.velocity, dt);
    particle.scale.addScalar(dt * 0.85);
    particle.userData.material.opacity = Math.max(0, particle.userData.life * 0.28);
    if (particle.userData.life <= 0) particle.visible = false;
  }
}

function setRaceSceneVisible(visible) {
  document.body.classList.toggle('is-showroom', !visible);
  ground.visible = visible;
  playerCar.visible = visible;
  for (const segment of roadSegments) segment.visible = visible;
  for (const barrier of barrierSegments) barrier.visible = visible;
  for (const detail of roadDetails) detail.visible = visible;
  for (const gantry of gantries) gantry.visible = visible;
  for (const building of buildings) building.visible = visible;
  for (const pole of poles) pole.visible = visible;
  for (const enemy of enemies) enemy.visible = visible;
  for (const boost of boosts) boost.visible = visible && boost.userData.active !== false;
  if (showroomGroup) showroomGroup.visible = !visible;
}

function updateShowroom(dt) {
  const time = performance.now() * 0.001;
  showroomGroup.rotation.y = Math.sin(time * 0.18) * 0.018;
  if (showroomGroup.userData.fan) showroomGroup.userData.fan.rotation.z += dt * 1.6;
  showroomCars.forEach((car, index) => {
    const selected = index === state.selectedCarIndex;
    const targetScale = (car.userData.baseScale ?? 1) * (selected ? 1.08 : 0.9);
    car.rotation.y = car.userData.showroomYaw + Math.sin(time * 0.7 + index) * 0.018;
    car.position.y = Math.sin(time * 1.2 + index * 0.9) * 0.012;
    car.scale.setScalar(THREE.MathUtils.lerp(car.scale.x, targetScale, 1 - Math.exp(-5 * dt)));
    for (const wheel of car.userData.wheels) wheel.rotation.x -= dt * (1.1 + index * 0.2);
    car.userData.trailMaterial.opacity = 0;
    car.userData.underglowMaterial.opacity = selected ? 0.36 : 0.16;
    if (car.userData.nameLabel) car.userData.nameLabel.material.opacity = THREE.MathUtils.lerp(car.userData.nameLabel.material.opacity, selected ? 1 : 0.46, 6 * dt);
  });
}

function updateWorld(dt) {
  if (!state.started) {
    setRaceSceneVisible(false);
    updateShowroom(dt);
    updateCamera(dt);
    updateLights();
    return;
  }

  setRaceSceneVisible(true);

  for (const segment of roadSegments) {
    const ahead = repeatAhead(segment.userData.index, SEGMENT_LENGTH, SEGMENT_COUNT);
    const sampleDistance = state.distance + ahead;
    const point = roadPointAt(sampleDistance, 0);
    segment.position.set(point.x, 0, point.z);
    segment.rotation.y = point.angle;
  }

  for (const barrier of barrierSegments) {
    const { index, side } = barrier.userData;
    const ahead = repeatAhead(index, BARRIER_SPACING, BARRIER_COUNT, 0);
    const sampleDistance = state.distance + ahead;
    const point = roadPointAt(sampleDistance, side * (ROAD_WIDTH / 2 + 1.08));
    barrier.position.set(point.x, 0, point.z);
    barrier.rotation.y = point.angle;
  }

  for (const detail of roadDetails) {
    const { index, spacing, laneOffset, yaw, offset } = detail.userData;
    const ahead = repeatAhead(index, spacing, ROAD_DETAIL_COUNT, offset);
    const sampleDistance = state.distance + ahead;
    const point = roadPointAt(sampleDistance, laneOffset);
    detail.position.set(point.x, 0.17, point.z);
    detail.rotation.y = point.angle + yaw;
  }

  for (const gantry of gantries) {
    const { index, spacing, offset } = gantry.userData;
    const ahead = repeatAhead(index, spacing, GANTRY_COUNT, offset);
    const sampleDistance = state.distance + ahead;
    const point = roadPointAt(sampleDistance, 0);
    gantry.position.set(point.x, 0, point.z);
    gantry.rotation.y = point.angle;
  }

  for (const building of buildings) {
    const { index, spacing, side, lateral } = building.userData;
    const ahead = repeatAhead(index, spacing, BUILDING_COUNT, 58);
    const sampleDistance = state.distance + ahead;
    const point = roadPointAt(sampleDistance, side * lateral);
    building.position.set(point.x, 0, point.z);
    building.rotation.y = point.angle + (side > 0 ? -0.08 : 0.08);
  }

  for (const pole of poles) {
    const { index, side, lateral } = pole.userData;
    const ahead = repeatAhead(index, 31, POLE_COUNT, 26);
    const sampleDistance = state.distance + ahead;
    const point = roadPointAt(sampleDistance, side * lateral);
    pole.position.set(point.x, 0, point.z);
    pole.rotation.y = point.angle;
  }

  updateBoosts(dt);
  updateEnemies(dt);
  updatePlayer(dt);
  updateCamera(dt);
  updateLights();
}

function updateBoosts(dt) {
  for (const boost of boosts) {
    boost.userData.ahead -= isPlaying() ? state.speed * dt : 16 * dt;
    if (boost.userData.ahead < -25) resetBoost(boost);
    const point = roadPointAt(state.distance + boost.userData.ahead, boost.userData.laneOffset);
    boost.position.set(point.x, 0.98 + Math.sin(performance.now() * 0.004 + boost.userData.index) * 0.14, point.z);
    boost.rotation.y = point.angle + performance.now() * 0.002;
    boost.rotation.z += dt * 2.4;

    if (!isPlaying()) continue;
    const dx = Math.abs(boost.userData.laneOffset - state.localX);
    if (boost.userData.ahead < 4.2 && boost.userData.ahead > -2.6 && dx < 2.7) {
      boost.visible = false;
      boost.userData.active = false;
      boost.userData.ahead = -50;
      state.nitro = Math.min(MAX_NITRO, state.nitro + 32);
      state.score += 300;
    }
  }
}

function updateEnemies(dt) {
  for (const enemy of enemies) {
    const data = enemy.userData;
    if (isPlaying()) {
      data.ahead -= (state.speed - data.speed) * dt;
    } else if (!state.started) {
      data.ahead -= 12 * dt;
    }

    if (data.ahead < -34 || data.ahead > 820) spawnEnemy(enemy, 190);

    const point = roadPointAt(state.distance + data.ahead, data.laneOffset);
    enemy.position.set(point.x, 0, point.z);
    enemy.rotation.y = point.angle + Math.sin(performance.now() * 0.0015 + data.index) * 0.025;
    for (const wheel of data.wheels ?? []) wheel.rotation.x -= dt * data.speed * (data.trafficKind === 'bike' ? 2.4 : 1.8);
    if (data.trailMaterial) {
      data.trailMaterial.opacity = (data.trafficKind === 'bus' || data.trafficKind === 'truck' ? 0.06 : 0.12) + Math.max(0, (data.speed - 26) / 70) * 0.18;
    }
    if (data.underglowMaterial) data.underglowMaterial.opacity = data.trafficKind === 'bike' ? 0.16 : 0.24;

    if (!isPlaying()) continue;
    const laneDelta = Math.abs(data.laneOffset - state.localX);
    const collisionLength = data.collisionLength ?? 4.2;
    const collisionWidth = data.collisionWidth ?? 2.15;
    if (Math.abs(data.ahead) < collisionLength * 0.52 && laneDelta < collisionWidth) {
      registerHit(24, data.laneOffset > state.localX ? -1.35 : 1.35);
      spawnEnemy(enemy, 420);
      continue;
    }

    if (data.ahead < -2.5 && !data.passed && laneDelta < collisionWidth + 1.1) {
      triggerNearMiss(enemy);
    }
  }
}

function updatePlayer(dt) {
  const point = roadPointAt(state.distance, state.localX);
  playerCar.position.set(point.x, 0, point.z);
  const steer = Number(input.right) - Number(input.left);
  playerCar.rotation.y = point.angle - state.lateralVelocity * 0.024 - steer * 0.06;
  playerCar.rotation.z = THREE.MathUtils.clamp(-state.lateralVelocity * 0.022, -0.18, 0.18);
  playerCar.rotation.x = input.brake ? -0.035 : 0;

  for (const wheel of playerCar.userData.wheels) {
    wheel.rotation.x -= dt * state.speed * 2.2;
  }

  const nitroActive = input.nitro && state.nitro > 0 && isPlaying();
  playerCar.userData.trailMaterial.opacity = THREE.MathUtils.lerp(
    playerCar.userData.trailMaterial.opacity,
    nitroActive ? 0.42 : 0,
    8 * dt
  );
  playerCar.userData.trail.scale.z = THREE.MathUtils.lerp(playerCar.userData.trail.scale.z, nitroActive ? 1.15 : 0.55, 8 * dt);
  playerCar.userData.underglowMaterial.opacity = THREE.MathUtils.lerp(
    playerCar.userData.underglowMaterial.opacity,
    0.28 + Math.min(state.speed / 130, 1) * 0.08,
    5 * dt
  );
}

function updateCamera(dt) {
  if (!state.started) {
    const time = performance.now() * 0.001;
    const selected = showroomCars[state.selectedCarIndex] ?? showroomCars[0];
    const baseX = selected?.position.x ?? 0;
    const baseZ = selected?.position.z ?? -8;
    tempVector.set(
      baseX - 2.1 + Math.sin(time * 0.28) * 0.8,
      2.15 + Math.sin(time * 0.52) * 0.08,
      baseZ + 11.7 + Math.cos(time * 0.22) * 0.35
    );
    camera.position.lerp(tempVector, 1 - Math.exp(-3.8 * dt));
    tempTarget.set(baseX + 0.35, 0.72, baseZ + 0.1);
    camera.lookAt(tempTarget);
    camera.fov = THREE.MathUtils.lerp(camera.fov, 37, 4.2 * dt);
    camera.updateProjectionMatrix();
    return;
  }

  const nitroActive = input.nitro && state.nitro > 0 && isPlaying();
  const followDistance = 7.2 + state.speed * 0.018;
  const height = 2.2 + state.speed * 0.008;
  const sideBias = window.innerWidth < 700 ? 0.85 : 2.15;
  const sideFollow = sideBias - state.lateralVelocity * 0.012;
  const shake = state.shake > 0 ? state.shake * 0.34 : 0;
  const shakeX = (Math.random() - 0.5) * shake;
  const shakeY = (Math.random() - 0.5) * shake * 0.55;
  tempVector.set(
    playerCar.position.x + sideFollow + shakeX,
    height + shakeY,
    playerCar.position.z + followDistance
  );
  camera.position.lerp(tempVector, 1 - Math.exp(-5.5 * dt));

  const lookDistance = 38 + state.speed * 0.13;
  const targetPoint = roadPointAt(state.distance + lookDistance, state.localX);
  tempTarget.set(targetPoint.x, 0.82, targetPoint.z);
  camera.lookAt(tempTarget);
  camera.fov = THREE.MathUtils.lerp(camera.fov, nitroActive ? 68 : 58, 5 * dt);
  camera.updateProjectionMatrix();
  state.shake = Math.max(0, state.shake - dt * 1.9);
}

function updateLights() {
  if (!state.started) {
    neonBlue.position.set(-9, 4.6, -4);
    neonRed.position.set(8, 3.8, -6);
    sun.position.set(-12, 22, 12);
    if (showroomCars[state.selectedCarIndex]) sun.target = showroomCars[state.selectedCarIndex];
    return;
  }
  neonBlue.position.set(playerCar.position.x - 12, 6, playerCar.position.z - 14);
  neonRed.position.set(playerCar.position.x + 14, 5, playerCar.position.z - 38);
  sun.position.set(playerCar.position.x - 24, 42, playerCar.position.z + 34);
  sun.target = playerCar;
}

function updateHud() {
  speedValue.textContent = Math.round(state.speed * 4.1).toString();
  scoreValue.textContent = Math.round(state.score).toLocaleString('tr-TR');
  comboValue.textContent = `x${state.multiplier.toFixed(1)}`;
  nitroBar.style.transform = `scaleX(${THREE.MathUtils.clamp(state.nitro / MAX_NITRO, 0, 1)})`;
  damageBar.style.transform = `scaleX(${THREE.MathUtils.clamp(state.health / MAX_HEALTH, 0, 1)})`;
}

function animate() {
  const dt = Math.min(clock.getDelta(), 0.033);
  if (!state.started) {
    state.distance += 14 * dt;
    state.speed = THREE.MathUtils.lerp(state.speed, 32, 2.5 * dt);
  } else if (isPlaying()) {
    updatePhysics(dt);
  } else if (state.gameOver) {
    state.speed = THREE.MathUtils.lerp(state.speed, 0, 1.8 * dt);
    state.distance += state.speed * dt * 0.28;
  }
  updateWorld(dt);
  updateSmoke(dt);
  updateHud();
  renderer.render(scene, camera);
}

function setInput(action, value) {
  if (!Object.hasOwn(input, action)) return;
  input[action] = value;
}

function handleKey(event, pressed) {
  const key = event.key.toLowerCase();
  if (keyMap.has(key)) {
    event.preventDefault();
    setInput(keyMap.get(key), pressed);
  }
  if (!pressed) return;
  if (!state.started && (key === 'arrowleft' || key === 'a')) selectGarageCar(state.selectedCarIndex - 1);
  if (!state.started && (key === 'arrowright' || key === 'd')) selectGarageCar(state.selectedCarIndex + 1);
  if (key === 'enter') startOrResume();
  if (key === 'escape' || key === 'p') {
    if (!state.started || state.gameOver) return;
    state.paused = !state.paused;
    if (state.paused) showMenu('pause');
    else hideMenu();
  }
  if (key === 'r') {
    resetGame();
    state.started = true;
    hideMenu();
  }
}

window.addEventListener('keydown', (event) => handleKey(event, true));
window.addEventListener('keyup', (event) => handleKey(event, false));

document.querySelectorAll('[data-hold]').forEach((button) => {
  const action = button.dataset.hold;
  const set = (value) => {
    setInput(action, value);
    button.classList.toggle('is-active', value);
  };
  button.addEventListener('pointerdown', (event) => {
    event.preventDefault();
    button.setPointerCapture(event.pointerId);
    set(true);
  });
  button.addEventListener('pointerup', () => set(false));
  button.addEventListener('pointercancel', () => set(false));
  button.addEventListener('lostpointercapture', () => set(false));
});

startButton.addEventListener('click', startOrResume);
garagePrev.addEventListener('click', () => selectGarageCar(state.selectedCarIndex - 1));
garageNext.addEventListener('click', () => selectGarageCar(state.selectedCarIndex + 1));
restartButton.addEventListener('click', () => {
  applyCarSpec(playerCar, GARAGE_CARS[state.selectedCarIndex]);
  resetGame();
  state.started = true;
  hideMenu();
});

window.addEventListener('resize', () => {
  const width = window.innerWidth;
  const height = window.innerHeight;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(width, height);
  camera.aspect = width / height;
  camera.updateProjectionMatrix();
});

showMenu('start');
renderer.setAnimationLoop(animate);
