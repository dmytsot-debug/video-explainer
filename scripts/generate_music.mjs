#!/usr/bin/env node
/**
 * Zero-dependency procedural Kurzgesagt-inspired ambient synth music generator.
 * Reads beats.json to match exact video length and shifts harmonic mood across acts:
 *   - 0% - 74%: Uplifting curiosity progression (Cmaj7 -> G/B -> Am7 -> Fmaj7)
 *   - 74% - 87%: Subtle tense suspended shift (Dm9 -> Esus4)
 *   - 87% - 100%: Radiant major resolution (Fmaj7 -> G6 -> Cmaj9)
 *
 * Strictly low-pass rolled off so narration speech frequencies remain crystal clear.
 *
 * Usage:
 *   node scripts/generate_music.mjs --beats public/narration/beats.json --out public/narration/music.wav [--bpm 112]
 */

import fs from "node:fs";
import path from "node:path";

const SAMPLE_RATE = 44100;

function parseArgs(argv) {
  const args = {};
  for (let i = 2; i < argv.length; i++) {
    if (argv[i].startsWith("--")) {
      const key = argv[i].slice(2);
      const val = argv[i + 1] && !argv[i + 1].startsWith("--") ? argv[++i] : "true";
      args[key] = val;
    }
  }
  return args;
}

function midiToHz(midi) {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

function encodeWavStereo16(left, right, sampleRate = SAMPLE_RATE) {
  const numSamples = left.length;
  const dataSize = numSamples * 4;
  const buffer = Buffer.alloc(44 + dataSize);

  buffer.write("RIFF", 0);
  buffer.writeUInt32LE(36 + dataSize, 4);
  buffer.write("WAVE", 8);
  buffer.write("fmt ", 12);
  buffer.writeUInt32LE(16, 16);
  buffer.writeUInt16LE(1, 20);
  buffer.writeUInt16LE(2, 22); // Stereo
  buffer.writeUInt32LE(sampleRate, 24);
  buffer.writeUInt32LE(sampleRate * 4, 28);
  buffer.writeUInt16LE(4, 32);
  buffer.writeUInt16LE(16, 34);
  buffer.write("data", 36);
  buffer.writeUInt32LE(dataSize, 40);

  for (let i = 0; i < numSamples; i++) {
    const l = Math.max(-1, Math.min(1, left[i]));
    const r = Math.max(-1, Math.min(1, right[i]));
    buffer.writeInt16LE(Math.round(l * 32767), 44 + i * 4);
    buffer.writeInt16LE(Math.round(r * 32767), 44 + i * 4 + 2);
  }
  return buffer;
}

// Act-aware chord progressions (MIDI notes: [bass, pad1, pad2, pad3, arp1, arp2, arp3, arp4])
const WONDER_CHORDS = [
  [48, 60, 64, 71, 64, 67, 71, 72], // Cmaj7
  [47, 59, 62, 67, 62, 67, 71, 74], // G/B
  [45, 57, 60, 67, 60, 64, 67, 72], // Am7
  [41, 57, 60, 64, 57, 60, 64, 69], // Fmaj7
];

const TENSION_CHORDS = [
  [50, 57, 60, 64, 57, 62, 64, 69], // Dm9
  [40, 59, 64, 69, 59, 64, 69, 71], // Esus4
];

const FINALE_CHORDS = [
  [41, 57, 60, 64, 60, 64, 69, 72], // Fmaj7
  [43, 59, 62, 67, 62, 67, 71, 74], // G6
  [48, 60, 64, 71, 64, 67, 71, 74], // Cmaj9
];

function getChordAt(progress, barIndex) {
  if (progress >= 0.87) {
    return FINALE_CHORDS[barIndex % FINALE_CHORDS.length];
  }
  if (progress >= 0.74) {
    return TENSION_CHORDS[barIndex % TENSION_CHORDS.length];
  }
  return WONDER_CHORDS[barIndex % WONDER_CHORDS.length];
}

function main() {
  const args = parseArgs(process.argv);
  const beatsPath = path.resolve(args.beats || "public/narration/beats.json");
  const outPath = path.resolve(args.out || "public/narration/music.wav");
  const bpm = Number(args.bpm || 112);

  if (!fs.existsSync(beatsPath)) {
    throw new Error(`beats.json not found at ${beatsPath}`);
  }
  const manifest = JSON.parse(fs.readFileSync(beatsPath, "utf8"));
  const durationSec = Math.max(5, (manifest.totalDurationMs || 60000) / 1000);
  const numSamples = Math.ceil(durationSec * SAMPLE_RATE);

  const left = new Float32Array(numSamples);
  const right = new Float32Array(numSamples);

  const beatSec = 60 / bpm;
  const barSec = beatSec * 4;
  const eighthSec = beatSec / 2;

  // Low-pass filter state for warm analog pad smoothing
  let lpL = 0;
  let lpR = 0;
  const padAlpha = (1 / SAMPLE_RATE) / (1 / (2 * Math.PI * 820) + 1 / SAMPLE_RATE);

  // Subtle stereo detune factors
  const detuneL = 0.9985;
  const detuneR = 1.0015;

  for (let i = 0; i < numSamples; i++) {
    const t = i / SAMPLE_RATE;
    const progress = t / durationSec;
    const barIndex = Math.floor(t / barSec);
    const barPhase = (t % barSec) / barSec;

    const chord = getChordAt(progress, barIndex);
    // Smooth bar cross-envelope so chord changes never click
    const barEnv = Math.min(1, barPhase / 0.08) * Math.min(1, (1 - barPhase) / 0.06);

    // 1. Warm sub-bass + 3-voice analog pad
    const bassHz = midiToHz(chord[0]);
    const bass = Math.sin(2 * Math.PI * bassHz * t) * 0.24 * barEnv;

    let padRawL = bass;
    let padRawR = bass;
    for (let v = 1; v <= 3; v++) {
      const hz = midiToHz(chord[v]);
      const pL = Math.sin(2 * Math.PI * hz * detuneL * t) + 0.18 * Math.sin(2 * Math.PI * hz * 2 * detuneL * t);
      const pR = Math.sin(2 * Math.PI * hz * detuneR * t) + 0.18 * Math.sin(2 * Math.PI * hz * 2 * detuneR * t);
      padRawL += pL * 0.14 * barEnv;
      padRawR += pR * 0.14 * barEnv;
    }

    lpL += padAlpha * (padRawL - lpL);
    lpR += padAlpha * (padRawR - lpR);

    // 2. Subtle muted Kurzgesagt-style marimba/pluck pulse (eighth notes)
    const stepIndex = Math.floor(t / eighthSec);
    const stepT = t % eighthSec;
    const arpMidi = chord[4 + (stepIndex % 4)];
    const arpHz = midiToHz(arpMidi);
    const pluckEnv = Math.min(1, stepT / 0.008) * Math.exp(-stepT * 12);
    // Soft sinusoidal marimba tone (no harsh upper harmonics competing with speech)
    const pluck = (Math.sin(2 * Math.PI * arpHz * stepT) + 0.12 * Math.sin(2 * Math.PI * arpHz * 2 * stepT)) * pluckEnv;
    const pan = stepIndex % 2 === 0 ? 0.62 : 0.38;
    const pluckGain = progress >= 0.74 && progress < 0.87 ? 0.11 : 0.16;

    // 3. Global fade-in (0.8s) & graceful fade-out (1.8s)
    const fadeIn = Math.min(1, t / 0.8);
    const fadeOut = Math.min(1, Math.max(0, (durationSec - t) / 1.8));
    const masterEnv = fadeIn * fadeOut;

    left[i] = (lpL * 0.78 + pluck * pluckGain * pan) * masterEnv;
    right[i] = (lpR * 0.78 + pluck * pluckGain * (1 - pan)) * masterEnv;
  }

  // Soft peak normalize to 0.55 so it sits effortlessly beneath narration
  let peak = 0;
  for (let i = 0; i < numSamples; i++) {
    peak = Math.max(peak, Math.abs(left[i]), Math.abs(right[i]));
  }
  if (peak > 0.001) {
    const scale = 0.55 / peak;
    for (let i = 0; i < numSamples; i++) {
      left[i] *= scale;
      right[i] *= scale;
    }
  }

  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  const wav = encodeWavStereo16(left, right);
  fs.writeFileSync(outPath, wav);
  console.log(`Generated ${outPath} (${durationSec.toFixed(2)}s, ${(wav.length / (1024 * 1024)).toFixed(2)} MB)`);
}

main();
