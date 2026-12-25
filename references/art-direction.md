# Multi-Style Art Direction & QA Gates (V6)

All 3 modes share the exact same audio, word-sync, caption, transition, and mastering pipeline—only the visual stage and `PostProcess mode` change.

---

## Mode 1: `3d` — 3D Studio + Documentary (`editorial-dark`, `PostProcess mode="cinema"`)

Best for hardware, physics, space, electronics, and mechanical cutaways.
- **~45% Real Web Photos & Clips (`<AnnotatedMedia>`):** Fetch 3–4 verified clean high-res NASA/Wikimedia images via `scripts/fetch_media.mjs`. Overlay live Vox-style SVG callouts (`reticle`, `ring`, leader arrows) and exact CC/public-domain attribution.
- **~40% Stylized Studio 3D Cutaways (`<ThreeStage>`):** Extruded PBR meshes (`MeshStandardMaterial`), `<StudioLights>` (warm key + cyan/amber rim), and continuous orbital `<StudioCamera3D>` sweeps + impact shakes.
- **~15% Kinetic Hits, Quotes & Scopes:** `<KineticHit>`, `<QuoteCard>`, and `useVoiceEnergy()` telemetry.
- **QA Reject Gate:** No black/blank WebGL frames (`--gl=angle`, fallback `--gl=swiftshader`), no plain `<rect>` flowcharts, no unrelated stock photos, no text overlapping bottom captions.

---

## Mode 2: `motion` — Minimal Tech / SaaS (`linear-dark`, `PostProcess mode="saas"`)

Best for software, economics, engineering trade-offs, data stories, and product strategy.
- **Canvas:** `<SaasBackdrop>` — obsidian `#05070D`, slowly drifting indigo (`#6366F1`) & cyan (`#22D3EE`) aurora orbs, precision dot/hairline grid.
- **Typography & Data:** `<TypographyReveal>` (masked slide-up headlines), `<KineticHit themeName="linear-dark">`, `<AnimatedMetricBar>` (tabular-nums animated comparisons with glowing leading caps).
- **Comparisons & Craft:** `<ComparePanel>` with crisp **technical cross-section SVGs** (filleted vs. 90° CNC pockets, uniform vs. sink-mark molded walls, consolidated assemblies)—never bare text-only boxes!
- **Real Media:** 2–4 clean attributed photos via `<MediaViewport>` (sleek metadata pill + animated reticle callouts).
- **QA Reject Gate:** Strict contrast, zero cluttered dashboards, zero unaligned SVG diagrams, zero caption overlap, and crisp modern hierarchy throughout.

---

## Mode 3: `illustrated` — Editorial Ink Character (`warm-paper`, `PostProcess mode="paper"`)

Best for biology, health, education, psychology, and warm story-driven explainers.
- **Canvas:** `<EditorialBackdrop>` — archival cream paper (`#FAF5E8` -> `#F1E6D2`), sunlit arch washes, delicate botanical silhouettes, subtle ground horizon line, and sepia edge wash (NEVER black cinema vignette!).
- **Modular Host (`<EditorialHost>`):** Star `"maya"`, `"alex"`, or `"sam"` with consistent `#1E1B18` charcoal ink strokes (`3.5px`), natural eye blinks, gaze shifting toward the board, voice-reactive lip sync (`voiceEnergy`), and dynamic pose changes (`explaining`, `pointing-right`, `pointing-left`, `holding-card`, `thinking`, `celebrating`, `surprised`).
- **Editorial World Props:** `<EditorialBoard>` (pinned cream paper board with offset ink shadow & corner tape), organic ink-and-wash SVG art (pathogens, cells, antibodies, blueprints, scrolls—zero crude boxes!), `<InkHighlighter>`, `<InkCalloutArrow>`, `<EditorialStatStamp>`, `<EditorialQuoteNote>`.
- **QA Reject Gate:** Inspect **at least 2 full-resolution individual frames** of `<EditorialHost>` + `<EditorialBoard>`! Verify clean arm/hand anatomy, zero awkward overlap between host and board, legible serif typography, warm paper feel (no muddy black vignette), and zero caption collision.

---

## Universal Rules Across All Modes

- Never reuse two identical consecutive shot framings.
- Never use plain opacity cross-fades; transition via `<ZoomThroughPortal>`, `<LiquidWaveWipe>`, or continuous camera moves.
- Always keep bottom `~120px` (16:9) / `~340px` (9:16) clear for karaoke captions.
