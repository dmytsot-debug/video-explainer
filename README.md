<div align="center">

# video-explainer

**An open-source AI Agent Skill that turns any topic, document, URL, or codebase into a ~60-second 1080p explainer video — with motion graphics, voice narration, word-synced captions, procedural music, and broadcast-mastered audio.**

[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](LICENSE)
[![Powered by Remotion](https://img.shields.io/badge/Rendered%20with-Remotion%204-0B84F3.svg)](https://www.remotion.dev/)
[![Node.js Only](https://img.shields.io/badge/Stack-100%25%20Node.js-339933.svg)](https://nodejs.org/)
[![Zero Paid APIs](https://img.shields.io/badge/API%20Cost-%240%20by%20default-10B981.svg)](#installation--quick-start)

<br />

[![Watch the Full 1080p Narrated Demo](assets/demo-preview.gif)](https://github.com/dmytsot-debug/video-explainer/releases/download/v1.0.0/video-explainer-promo-16x9.mp4)

**[▶ Watch / Download the Full 1080p Narrated Demo MP4 (with Audio)](https://github.com/dmytsot-debug/video-explainer/releases/download/v1.0.0/video-explainer-promo-16x9.mp4)**

*This promo video was generated autonomously by the `video-explainer` skill itself — demonstrating all three visual modes, word-synced narration, procedural music, pre-render QA, and `-14 LUFS` mastering.*

</div>

---

## Installation & Quick Start

### Prerequisites

- **Node.js 18+ (20+ recommended)** and `npm`
- **No Python**, **no global FFmpeg**, and **no paid API keys** required by default.

### 1. Install as an AI Agent Skill

```bash
npx skills add dmytsot-debug/video-explainer
```

*(Or clone manually into your agent's skills directory:)*

```bash
git clone https://github.com/dmytsot-debug/video-explainer.git
```

### 2. One-Time Dependency Setup

```bash
npm install --prefix scripts
npm install --prefix template
```

### 3. Prompt Your Agent

Ask your agent to make a video in natural language — optionally choosing a style or aspect ratio:

```text
Make a 60-second explainer video on how a brushless drone ESC works (--style 3d)
Explain Design for Manufacturing trade-offs (--style motion)
Explain how vaccines train your immune system (--style illustrated)
Turn this README into a 9:16 vertical explainer video (--style auto)
```

### Optional: Higher-End Voice Providers

By default, narration uses free Microsoft Edge neural voices (`en-US-AndrewMultilingualNeural` via `@andresaya/edge-tts`). If you *want* to use a paid voice provider, set one of these environment variables locally (never commit keys):

- `ELEVENLABS_API_KEY` — ElevenLabs TTS with word timestamps
- `OPENAI_API_KEY` — OpenAI TTS API

---

## Three Visual Styles (`--style auto | 3d | motion | illustrated`)

All three modes share the exact same audio, word-sync, caption, transition, QA, and mastering engine — only the visual stage and finishing grade swap to fit your topic:

| `--style 3d` (3D Studio + Documentary) | `--style motion` (Linear / SaaS) | `--style illustrated` (Editorial Ink) |
| :---: | :---: | :---: |
| ![3D Studio Mode](assets/style-3d.jpg) | ![Linear Motion Mode](assets/style-motion.jpg) | ![Editorial Ink Mode](assets/style-illustrated.jpg) |
| **Apple Keynote / Veritasium** | **Linear / Stripe Launch Film** | **Vox / Storyset Character** |
| Three.js PBR cutaways (`<ThreeStage>`), spherical orbital camera sweeps, NASA/Wikimedia photos with live SVG callouts (`<AnnotatedMedia>`), and cinema film grain. | Obsidian dark-glass cards (`<GlassCard>`), drifting aurora backdrops, masked typography reveals, animated metric bars, and technical cross-section diffs (`<ComparePanel>`). | Warm archival cream paper & charcoal-ink world starring an articulated SVG host (`maya`, `alex`, `sam`) with auto-blinks, gaze tracking, and voice-reactive lip sync. |
| **Best for:** Hardware, electronics, space, physics, mechanical cutaways. | **Best for:** Software, product, economics, DFM, data stories. | **Best for:** Biology, health, education, everyday concepts, storytelling. |

> **Auto-routing (`--style auto`):** When you don't specify a mode, the agent inspects the topic and routes physical mechanisms/space → `3d`, software/metrics/processes → `motion`, and human/biological/story-driven topics → `illustrated`.

---

## How It Works

Instead of generating fragile slideshow frames or calling expensive video-gen APIs, `video-explainer` drives **real programmable motion graphics in Remotion** through an autonomous 6-stage pipeline:

```mermaid
flowchart LR
    A["Prompt, Doc, URL or Codebase"] --> B["1. Script & Beats<br/>(12-13 shots, ~60s)"]
    B --> C["2. Word-Exact Audio<br/>(Edge-TTS + Music + 8 SFX)"]
    C --> D["3. Real Media Fetch<br/>(NASA / Wikimedia Commons)"]
    D --> E["4. Visual Stage<br/>(3D / Motion / Illustrated)"]
    E --> F["5. Pre-Render QA<br/>(Contact Sheet Check)"]
    F --> G["6. 1080p MP4 Render<br/>(-14 LUFS Mastered)"]
```

### Key Engineering Highlights

- **Word-Exact Visual & Foley Sync:** Narration is synthesized *first*, producing millisecond word boundaries (`timestamps.json` & `beats.json`). `createWordSync()` locks camera impacts, callouts, character gestures, and 8 procedural `<FoleyCue>` effects (`whoosh`, `pop`, `chime`, `tick`, `splash`, `zap`, `thud`, `hum`) to exact spoken syllables.
- **Realistic Easing vs. Mathematical Linearity:** Physical objects, characters, and 3D/2.5D camera moves use smooth ease-in-out / ease-out / spring curves (`EASE.inOut`, `EASE.dramatic`, `springProgress`). `linearMath()` is reserved strictly for constant-rate scientific phenomena (constant-RPM spin, DC drift, wave phase, plots).
- **Zero Plain Opacity Cross-Fades:** Scenes connect through `<ZoomThroughPortal>`, `<LiquidWaveWipe>`, or continuous orbital camera sweeps.
- **Mandatory Pre-Render Visual QA:** Before committing to a full 1080p MP4 render, `scripts/render_qa_frames.mjs` captures every shot in one fast bundle and stitches a PNG contact sheet (`qa-contact-sheet.png`) using pure Node `zlib` so the agent inspects for layout, clipping, WebGL health, and Silhouette-Test defects first.
- **100% Node.js Stack (Zero Python / Zero Global FFmpeg):** Uses Remotion's bundled FFmpeg/FFprobe binaries for audio normalization, mastering, and verification. No separate Python or FFmpeg install needed.
- **Cloud-Drive Safe Staging:** Temporary render workspaces (including `node_modules`) are staged in OS temp outside OneDrive/Dropbox to avoid cloud-sync churn, then cleaned up after `ffprobe` verification.
- **Broadcast Mastering (`-14 LUFS`):** Procedural ambient synth music (`generate_music.mjs`) auto-ducks smoothly beneath narration (`-20 dB` speech pocket), then `master_video.mjs` masters the final MP4 to `-14 LUFS / -1.5 dBTP`.

---

## Repository Structure

```text
video-explainer/
├── SKILL.md                       # Skill instructions & 6-stage autonomous workflow
├── assets/                        # Lightweight README GIF preview & 3-style thumbnails
├── references/
│   ├── art-direction.md           # Art-direction & QA reject gates for all 3 modes
│   ├── motion-and-svg.md          # 3D orbits, 2.5D camera impacts, easing & word sync
│   └── script-and-beats.md        # Fact-grounding, rapid pacing & script.json schema
├── scripts/
│   ├── generate_sfx.mjs           # Synthesizes 8 procedural WAV foley cues
│   ├── generate_narration.mjs     # Edge-TTS (or optional ElevenLabs/OpenAI) + word sync
│   ├── generate_music.mjs         # Procedural act-aware ambient synth music bed
│   ├── fetch_media.mjs            # Public-domain/CC media fetcher (NASA / Wikimedia)
│   ├── render_qa_frames.mjs       # Fast single-bundle WebGL QA contact-sheet builder
│   └── master_video.mjs           # FFmpeg loudness mastering (-14 LUFS / -1.5 dBTP)
└── template/                      # Remotion 4 + Three.js + TypeScript starter project
    └── src/
        ├── ThreeStage.tsx         # Stylized Studio 3D stage & spherical orbit camera
        ├── AnnotatedMedia.tsx     # Documentary photo/clip with live Vox SVG callouts
        ├── MotionPrimitives.tsx   # Linear/SaaS glass cards, bars, diffs & type reveals
        ├── EditorialHost.tsx      # Modular SVG character rig (maya / alex / sam)
        ├── EditorialInk.tsx       # Warm archival paper world, boards, stamps & quotes
        ├── Camera.tsx             # 2.5D perspective camera with impact shake
        ├── Captions.tsx           # Word-exact karaoke captions
        ├── ChapterRail.tsx        # Top segmented shot progress rail
        ├── PostProcess.tsx        # Mode-matched grain, vignette & bloom (cinema/saas/paper)
        └── wordSync.ts            # Syllable-exact animation & foley timing helpers
```

---

## Security & Privacy

- Zero hardcoded API keys, tokens, credentials, or personal endpoints.
- Optional cloud TTS providers (`ELEVENLABS_API_KEY`, `OPENAI_API_KEY`) are read exclusively from runtime environment variables.
- `.gitignore` excludes `.env*`, private keys (`*.pem`, `*.key`, `*.p12`, `*.pfx`), `node_modules/`, `.cache/`, `.remotion/`, `runs/`, `demos/`, and rendered `*.mp4` artifacts.

---

## License

MIT License — see [LICENSE](LICENSE).
