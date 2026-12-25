# 3D Cinema Camera, Particle Physics & Word-Sync Guide (V5)

## 1. Realistic Physical Easing vs. Mathematical Linearity

- **Default (all 3D camera orbits, 2.5D pans/tilts, morphs, plunges, wipes):** ALWAYS use `easeInOut`, `easeOut`, `EASE.dramatic`, `anticipateAndMove()`, or `springProgress()`. Never use bare linear `interpolate()` for physical or camera motion.
- **Smart Exception (`linearMath()`):** Use ONLY when constant velocity is the scientific/mathematical truth (constant-RPM brushless motor rotation, uniform DC electron drift, constant-feed CNC toolpath, traveling wave phase, plots).

## 2. Dynamic Cinema Camera (`<ThreeStage>` & `<CameraRig>`)

- **3D Orbital Camera (`template/src/ThreeStage.tsx`):** Drive `<StudioCamera3D>` via `OrbitCameraKeyframe[]` (`radius`, `azimuth`, `elevation`, `target`, `fov`, `easing`). Sweep boldly across angles—isometric hero (`el: 28°`) → low macro glide (`el: 12°`, tight `radius`) → overhead plan (`el: 65°`)—and trigger subtle damped camera shake via `impacts` on explosions, chatter, or kinetic slams!
- **Remotion Three.js Rules:** Always animate 3D meshes from `useCurrentFrame()` (NEVER `useFrame` delta). Any `<Sequence>` inside `<ThreeCanvas>` must set `layout="none"`. On Windows, render with `--gl=angle` (set in `remotion.config.ts`).
- **2.5D Perspective Camera (`template/src/Camera.tsx`):** Use `tiltX`, `tiltY`, `perspective`, and `impacts` on `<CameraRig>` + `<ParticleField mode="sparks"|"swirl"|"flow"|"debris" />` for rich secondary motion.

## 3. Word-Exact Sync & Physical Transitions

- Use `createWordSync(manifest, fps)` (`sync.at`, `sync.range`, `sync.spring`, `sync.anticipate`) so every `<AnnotatedMedia>` callout, 3D emissive pulse, and `<FoleyCue>` (`whoosh`, `pop`, `chime`, `tick`, `splash`, `zap`, `thud`, `hum`) lands on the exact spoken syllable.
- Ban plain opacity cross-fades: transition between `<AnnotatedMedia>` and `<ThreeStage>` via `<ZoomThroughPortal>`, `<LiquidWaveWipe>`, or whip-zoom cuts.
