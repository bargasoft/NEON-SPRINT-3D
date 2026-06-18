# Neon Sprint URP Visual Kit

This folder is a Unity URP visual-quality starter kit for a premium mobile arcade racing feel. It does not copy Asphalt 9 assets, UI, logos, names, or track layouts. It only prepares the technical visual layer: post process, car paint, nitro visuals, camera feel, and mobile quality tiers.

Current repository is not a Unity project. Copy `UnityURPVisualKit/Assets/NeonSprintVisuals` into the `Assets` folder of the new Unity URP project.

## Files Added

- `Assets/NeonSprintVisuals/Scripts/ArcadeCameraVisualController.cs`
- `Assets/NeonSprintVisuals/Scripts/NitroVisualController.cs`
- `Assets/NeonSprintVisuals/Scripts/CarPaintMaterialBinder.cs`
- `Assets/NeonSprintVisuals/Scripts/MobileQualityProfileController.cs`
- `Assets/NeonSprintVisuals/Scripts/URPPostProcessBootstrapper.cs`

## Scope

First demo target:

- 1 car
- 1 short track
- nitro visuals
- camera visual feel
- global post process
- mobile quality profiles

This kit does not change input, level flow, vehicle physics, scene names, or gameplay mechanics.

## Required Unity Project State

Before using these scripts, check:

- Project uses URP.
- `Packages/manifest.json` contains `com.unity.render-pipelines.universal`.
- `Project Settings > Player > Other Settings > Color Space` is `Linear`.
- Main URP Pipeline Asset has HDR enabled for Medium and above profiles.
- Camera has URP Additional Camera Data.
- A Global Volume exists, or add `URPPostProcessBootstrapper` to an empty GameObject.

If the new project is not URP, do not convert automatically. Report it first and decide whether to convert.

## Inspector Setup

### 1. Global Post Process

Create an empty GameObject:

- Name: `Visual_GlobalVolume`
- Add `Volume`
- Enable `Is Global`
- Add `URPPostProcessBootstrapper`
- From component menu, run `Apply Premium Arcade Defaults`

Expected overrides:

- Bloom
- Color Adjustments
- Vignette
- Motion Blur, disabled by default

Recommended values:

- Bloom threshold: `1.08`
- Bloom intensity: `0.45 - 0.90` depending on quality tier
- Vignette intensity: `0.16 - 0.25`
- Saturation: `8 - 16`
- Contrast: `8 - 16`

### 2. Camera

Attach `ArcadeCameraVisualController` to the main gameplay camera.

Assign:

- `Target`: player car root
- `Target Rigidbody`: player car Rigidbody, optional but recommended
- `Controlled Camera`: same Camera component

Hook from existing gameplay code without changing input:

```csharp
cameraVisuals.SetNitro(nitro01);
cameraVisuals.SetDriftAmount(driftSigned01);
cameraVisuals.SetAirborne(airborne01);
cameraVisuals.AddCollisionShake(1f);
```

Do not replace the existing input system. This script only controls visual follow, FOV, roll, and shake.

### 3. Nitro

Attach `NitroVisualController` to the player car or a child object.

Assign:

- Exhaust particle systems
- Speed line particle systems
- Emissive renderers for exhaust/glow meshes
- Optional nitro lights
- Optional `ArcadeCameraVisualController`

Hook from existing nitro state:

```csharp
nitroVisuals.SetNitroIntensity(nitro01);
```

### 4. Car Paint

Attach `CarPaintMaterialBinder` to the car root.

Assign renderers by material group:

- Body renderers
- Glass renderers
- Rim renderers
- Headlight renderers
- Tail light renderers

URP Lit shader recommendations:

- Body metallic: `0.75 - 0.9`
- Body smoothness: `0.88 - 0.96`
- Clear coat mask: `0.75 - 1`
- Clear coat smoothness: `0.9 - 1`
- Glass smoothness: `0.9+`
- Rims metallic: `1`
- Light meshes use emission.

Reflection probes should be placed around garage, tunnel, neon areas, and key track sections.

### 5. Mobile Quality Profiles

Create an empty GameObject:

- Name: `Visual_QualityController`
- Add `MobileQualityProfileController`

Assign:

- URP Pipeline Asset
- gameplay cameras
- global volume

Preset behavior:

- Low: 30 FPS target, low render scale, low bloom, no motion blur
- Medium: 60 FPS target, moderate render scale, bloom on, no motion blur
- High: 60 FPS target, full render scale, controlled motion blur
- Ultra: 60 FPS target, higher render scale, stronger bloom, 4x MSAA

Use Ultra only on stronger devices.

## Track Atmosphere Checklist

For a short demo track:

- Put Reflection Probes near garage, tunnel entrances, neon signs, wet road sections.
- Use Light Probe Groups along the driving path.
- Bake static building and road-side lighting.
- Prefer baked lights over realtime point lights.
- Use emissive materials for neon signs, tunnel strips, arrows, and road-side panels.
- Add low-density speed particles near camera, not across the whole track.
- Add small road decals: tire marks, repair patches, wet highlights, lane wear.

## Missing Asset List

Needed for premium result:

- Car body material slots separated from glass/rims/tires/lights
- Car paint detail normal map
- Car paint flake/noise mask
- Asphalt albedo/normal/roughness textures
- Wet road mask or decal texture
- Neon sign emissive textures
- Tunnel light-strip meshes/materials
- Nitro flame particle prefab
- Nitro smoke particle prefab
- Speed line particle prefab
- Reflection probe placement prefab
- LOD meshes for car and roadside props

Without these assets, the code can drive the visual system, but final quality will still look prototype-level.

## Performance Risks

- Bloom plus HDR can be expensive on low-end devices.
- Motion blur should stay off on Low and Medium.
- Realtime reflection is too expensive for mobile; use baked or blended reflection probes.
- Realtime point lights should be limited and short range.
- Particle counts must scale with `ParticleBudgetMultiplier`.
- Too many unique materials will increase draw calls.
- Large transparent effects can overdraw heavily on mobile GPUs.
- 4x MSAA plus high render scale should be Ultra-only.
- Use LODGroup on traffic, buildings, barriers, signs, and props.

## Validation Plan

When the Unity project exists:

1. Open the short demo scene.
2. Confirm URP and Linear Color Space.
3. Add Global Volume and apply defaults.
4. Attach camera/nitro/car paint scripts.
5. Test Low, Medium, High, Ultra profiles.
6. Capture 30 FPS and 60 FPS device profiles separately.
7. Check overdraw, batches, triangles, and particle counts in Unity Profiler.

