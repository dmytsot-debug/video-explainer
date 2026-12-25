---
name: video-explainer
description: Turns any topic, document, URL, or codebase into a ~60-second 1080p motion-graphics explainer video (16:9 default or 9:16 vertical) with 3 selectable visual styles (--style auto | motion | 3d | illustrated), word-exact narration & foley sync, procedural music, and karaoke captions. Use when the user asks to create an explainer video, 60-second animated breakdown, narrated motion-graphics video, or visual explainer on a topic.
---

# Video Explainer

Autonomous, zero-pause workflow that turns any topic into a **~60-second 1080p explainer MP4** in Remotion with word-exact narration, procedural music, foley cues, karaoke captions, and `-14 LUFS` mastering.

## Visual Styles (`--style auto | motion | 3d | illustrated`)

Choose a visual style explicitly or let `auto` route by topic:

| Mode | Aesthetic | Theme & PostProcess | Primary Building Blocks | Best For |
| --- | --- | --- | --- | --- |
| `3d` | **3D Studio + Documentary** (Apple Keynote / Veritasium) | `editorial-dark` · `mode="cinema"` | `<ThreeStage>`, `<StudioCamera3D>`, `<AnnotatedMedia>`, `<KineticHit>`, `<QuoteCard>` | Hardware, engineering, physics, space, mechanical cutaways |
| `motion` | **Minimal Tech / SaaS** (Linear / Stripe) | `linear-dark` · `mode="saas"` | `<SaasBackdrop>`, `<GlassCard>`, `<AnimatedMetricBar>`, `<ComparePanel>`, `<TypographyReveal>`, `<MediaViewport>` | Software, product, strategy, economics, DFM/metrics, data stories |
| `illustrated` | **Editorial Ink Character** (Vox / Storyset) | `warm-paper` · `mode="paper"` | `<EditorialBackdrop>`, `<EditorialHost preset="maya\|alex\|sam">`, `<EditorialBoard>`, `<InkHighlighter>`, `<InkCalloutArrow>`, `<EditorialStatStamp>`, `<EditorialQuoteNote>` | Biology, health, education, human-centered stories, approachable explainers |

**Auto-routing rule (`--style auto`):**
- Physical mechanisms, hardware, electronics, space, or machines → **`3d`**
- Software, business, design systems, metrics, manufacturing trade-offs, or processes → **`motion`**
- Biology, medicine, psychology, everyday concepts, or story-driven teaching → **`illustrated`**

## Core Operating Rules

1. **Zero pauses / no script sign-off gates:** Execute end-to-end autonomously so learners get a finished video immediately.
2. **Tight ~60s Script Pacing:** Target **12–13 punchy shots, ~135–150 words total** (~58–68 seconds voiced). Never bloat scripts to 90s unless asked.
3. **Hard Craft / Silhouette Test (ZERO Slide Decks, ZERO Box Flowcharts):**
   - `3d`: Every object must be immediately recognizable as an extruded 3D PBR mesh or real photo—never plain `<rect>` boxes or `?` circles.
   - `motion`: Crisp Linear dark-glass hierarchy, tabular-nums data bars, precision technical cross-sections inside `<ComparePanel>`, and clean attributed photos inside `<MediaViewport>`.
   - `illustrated`: Star `<EditorialHost>` with voice-reactive lip sync, natural blinks, gaze tracking, and pose changes pointing at rich organic ink-and-wash SVG art on `<EditorialBoard>`.
4. **Realistic Easing vs. Math Linearity:** Always use `easeInOut`, `easeOut`, `EASE.dramatic`, `anticipateAndMove()`, or `springProgress()` for physical/camera/character motion. Use `linearMath()` ONLY for constant-rate physics/math (constant-RPM spin, DC drift, wave phase, plots). Zero plain opacity cross-fades—use `<ZoomThroughPortal>`, `<LiquidWaveWipe>`, or continuous camera moves.
5. **Word-Exact Visual & Foley Sync:** Synthesize narration FIRST, then lock animations, host gestures, callouts, and `<FoleyCue>` hits (`whoosh`, `pop`, `chime`, `tick`, `splash`, `zap`, `thud`, `hum`) to exact syllables via `createWordSync(manifest, fps)`.
6. **OS Temp Staging (Cloud-Drive Safe):** Stage temporary runs in OS temp/scratch (outside OneDrive/Dropbox) and write final MP4s to workspace `demos/` or `out/`. Delete the scratch folder after `ffprobe` verification.
7. **Mandatory Pre-Render Visual QA:** Capture all shots via `scripts/render_qa_frames.mjs` (automatically uses `--gl=angle` on Windows), inspect `qa-contact-sheet.png` (+ individual close-ups for `3d` / `illustrated`) via `read_file`, fix every defect, and re-verify BEFORE rendering the MP4.
8. **Render from `<runDir>`:** Always `Set-Location <runDir>` (or `cd <runDir>`) before running `npx remotion render` so `public/media/*` resolves locally without 404s.

## Autonomous 6-Stage Workflow

```powershell
# First-time setup: npm install --prefix scripts ; npm install --prefix template
# 1-3. Stage temp workspace outside OneDrive, pick --style (auto|motion|3d|illustrated), write 12-13 shot script.json (~140w), then:
node scripts/generate_sfx.mjs --out "$runDir\public\sfx"
node scripts/generate_narration.mjs --script "$runDir\script.json" --out "$runDir\public\narration" --remotion-dir $runDir
node scripts/generate_music.mjs --beats "$runDir\public\narration\beats.json" --out "$runDir\public\narration\music.wav"
# For 3d & motion modes, fetch 3-4 verified clean photos:
node scripts/fetch_media.mjs --source <nasa|wikimedia|url> --query "<terms>" --out "$runDir\public\media" --name <slug>

# 4-6. Author MotionCanvas.tsx, typecheck, QA, render from $runDir & master to -14 LUFS:
npm run typecheck --prefix $runDir
node scripts/render_qa_frames.mjs --project $runDir --composition ExplainerLandscape --out "$runDir\qa\landscape"
Push-Location $runDir; npx remotion render src/index.ts ExplainerLandscape out/raw-16x9.mp4 --gl=angle --concurrency=4; Pop-Location
node scripts/master_video.mjs --input "$runDir\out\raw-16x9.mp4" --output "demos\<slug>-16x9.mp4" --remotion-dir $runDir
```

## Reference Guides

- [references/script-and-beats.md](references/script-and-beats.md) — Fact-grounding, rapid 12–13 shot pacing (~140w / ~60s), and `script.json` schema.
- [references/art-direction.md](references/art-direction.md) — Art-direction & QA reject gates for all 3 modes (`3d`, `motion`, `illustrated`).
- [references/motion-and-svg.md](references/motion-and-svg.md) — `<ThreeStage>` 3D orbits, 2.5D camera impacts, `ParticleField`, word-exact sync, and easing rules.
