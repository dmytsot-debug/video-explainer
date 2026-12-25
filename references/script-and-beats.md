# Script & Rapid-Shot Pacing Guide

## 1. Fact-Grounding First

Users invoke this skill to learn topics they may not know yet and will not review the script beforehand:
- Ground all claims, formulas, and numbers in the supplied doc/URL/codebase (or quick verification search for general topics).

## 2. The 60-Second Rapid-Cut Budget

Holding one static visual for 10 seconds makes viewers tune out. Structure every ~60s explainer like broadcast motion graphics:
- **Total words:** **140–160 words** (~55–64 seconds at Edge-TTS narration speed).
- **Shot count:** **10 to 15 rapid visual shots** (**3.5–5.0 seconds per shot**, roughly **9–15 words per beat**).
- **Tight pauses:** Use `pauseAfterMs: 120–160` between shots (`420` on the final shot) so narration flows continuously with crisp rhythm.
- **One visual action per shot:** Every shot must introduce a distinct camera move (whip-pan, zoom plunge, pull-back, tracking shot) or physical visual transformation (split, morph, ignition, collision).

## 3. Recommended Rapid-Shot Arc (12–14 Shots)

| Shots | Phase | Camera & Visual Rhythm |
| :--- | :--- | :--- |
| `shot-01` – `shot-02` | **Hook & Reveal** | Macro hero object push-in → physical split/morph revealing the inner system |
| `shot-03` – `shot-04` | **Spatial Tour** | Whip-pan left (part A) → whip-pan right across parallax background (part B) |
| `shot-05` | **Core Principle Cutaway** | Snappy match-cut showing the underlying tension/rule visually |
| `shot-06` – `shot-07` | **Ultra-Macro Cause** | Zoom plunge into microscopic action → tilt/track upward following the result |
| `shot-08` – `shot-09` | **Tracking & Payoff Hit** | Sideways tracking shot along flow → hero close-up + kinetic number/voltage pop |
| `shot-10` – `shot-11` | **Opposite End Reaction** | Sweep & plunge to receiving side → visible physical buildup/transformation |
| `shot-12` – `shot-13` | **Twist & Living Loop** | Wide pull-back showing bottleneck → missing piece swoops in → majestic finale |

## 4. Visual-First Writing Rules

- **Write for the ear, show with the eye:** Narration explains *what's happening and why*; the canvas physically *performs* it.
- **No slide-headline narration:** Never put a sentence on screen that repeats the narrator. Use short micro-tags (`Zn²⁺`, `1.10 V`, `OXIDATION`) attached directly to moving objects.

## 5. `script.json` Schema

```json
{
  "title": "How a Galvanic Cell Works",
  "theme": "editorial-dark",
  "aspect": "16:9",
  "captions": true,
  "voice": "en-US-AndrewMultilingualNeural",
  "beats": [
    {
      "id": "shot-01",
      "label": "Macro Battery",
      "narration": "Ever wonder how a simple battery turns metal and salt water into electricity?",
      "visualBrief": "Oversized glowing battery pushes in with sparks off the positive terminal.",
      "sfx": "whoosh",
      "pauseAfterMs": 130
    }
  ]
}
```
