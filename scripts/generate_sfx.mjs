#!/usr/bin/env node
/**
 * Procedural, license-free SFX & micro-foley synthesizer for video-explainer.
 * Generates 8 subtle 44.1kHz 16-bit mono PCM WAV cues (zero external deps):
 *   - whoosh.wav (~0.32s): airy filtered noise sweep with ease-in-out envelope
 *   - pop.wav    (~0.11s): gentle upward pitch-bent sine bubble
 *   - chime.wav  (~0.55s): warm harmonic fifth bell (C5 + G5)
 *   - tick.wav   (~0.05s): crisp soft damped click
 *   - splash.wav (~0.38s): liquid droplet pitch-up bloop + filtered water shimmer
 *   - zap.wav    (~0.24s): crisp electric arc crackle + rising resonant buzz
 *   - thud.wav   (~0.18s): warm low sub-bass physical impact (115Hz -> 42Hz)
 *   - hum.wav    (~0.45s): warm harmonic energy bloom (180Hz + 360Hz)
 *
 * Usage:
 *   node scripts/generate_sfx.mjs --out <dir>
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

function encodeWavMono16(samples, sampleRate = SAMPLE_RATE) {
  const numSamples = samples.length;
  const dataSize = numSamples * 2;
  const buffer = Buffer.alloc(44 + dataSize);

  buffer.write("RIFF", 0);
  buffer.writeUInt32LE(36 + dataSize, 4);
  buffer.write("WAVE", 8);
  buffer.write("fmt ", 12);
  buffer.writeUInt32LE(16, 16);
  buffer.writeUInt16LE(1, 20);
  buffer.writeUInt16LE(1, 22);
  buffer.writeUInt32LE(sampleRate, 24);
  buffer.writeUInt32LE(sampleRate * 2, 28);
  buffer.writeUInt16LE(2, 32);
  buffer.writeUInt16LE(16, 34);
  buffer.write("data", 36);
  buffer.writeUInt32LE(dataSize, 40);

  for (let i = 0; i < numSamples; i++) {
    const clamped = Math.max(-1, Math.min(1, samples[i]));
    buffer.writeInt16LE(Math.round(clamped * 32767), 44 + i * 2);
  }
  return buffer;
}

function createRng(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function synthWhoosh() {
  const n = Math.floor(SAMPLE_RATE * 0.32);
  const out = new Float32Array(n);
  const rng = createRng(4201);
  let lp1 = 0;
  let lp2 = 0;
  for (let i = 0; i < n; i++) {
    const u = i / (n - 1);
    const env = Math.sin(Math.PI * u) ** 2;
    const white = rng() * 2 - 1;
    const cutoffHz = 280 + 1850 * Math.sin(Math.PI * u) ** 1.4;
    const alpha = (1 / SAMPLE_RATE) / (1 / (2 * Math.PI * cutoffHz) + 1 / SAMPLE_RATE);
    lp1 += alpha * (white - lp1);
    lp2 += alpha * (lp1 - lp2);
    out[i] = lp2 * env * 0.85;
  }
  return out;
}

function synthPop() {
  const n = Math.floor(SAMPLE_RATE * 0.11);
  const out = new Float32Array(n);
  let phase = 0;
  for (let i = 0; i < n; i++) {
    const u = i / (n - 1);
    const t = i / SAMPLE_RATE;
    const freq = 260 + 360 * (1 - (1 - u) ** 3);
    phase += (2 * Math.PI * freq) / SAMPLE_RATE;
    out[i] = Math.sin(phase) * Math.min(1, t / 0.008) * Math.exp(-t * 32) * 0.55;
  }
  return out;
}

function synthChime() {
  const n = Math.floor(SAMPLE_RATE * 0.55);
  const out = new Float32Array(n);
  const f1 = 523.25;
  const f2 = 783.99;
  for (let i = 0; i < n; i++) {
    const t = i / SAMPLE_RATE;
    const tone1 =
      (Math.sin(2 * Math.PI * f1 * t) + 0.22 * Math.sin(2 * Math.PI * f1 * 2 * t)) *
      Math.min(1, t / 0.012) *
      Math.exp(-t * 6.5);
    const t2 = Math.max(0, t - 0.045);
    const tone2 =
      (Math.sin(2 * Math.PI * f2 * t2) + 0.18 * Math.sin(2 * Math.PI * f2 * 2 * t2)) *
      (t >= 0.045 ? Math.min(1, t2 / 0.015) : 0) *
      Math.exp(-t2 * 7.2);
    out[i] = (tone1 * 0.38 + tone2 * 0.32) * 0.85;
  }
  return out;
}

function synthTick() {
  const n = Math.floor(SAMPLE_RATE * 0.05);
  const out = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const t = i / SAMPLE_RATE;
    const tone = Math.sin(2 * Math.PI * 1100 * t) * 0.7 + Math.sin(2 * Math.PI * 2200 * t) * 0.3;
    out[i] = tone * Math.min(1, t / 0.002) * Math.exp(-t * 95) * 0.45;
  }
  return out;
}

function synthSplash() {
  const n = Math.floor(SAMPLE_RATE * 0.38);
  const out = new Float32Array(n);
  const rng = createRng(9107);
  let phase1 = 0;
  let phase2 = 0;
  let lp = 0;
  for (let i = 0; i < n; i++) {
    const t = i / SAMPLE_RATE;
    const u = i / (n - 1);
    // Primary droplet bloop (220Hz -> 690Hz)
    const f1 = 220 + 470 * Math.min(1, t / 0.12) ** 1.6;
    phase1 += (2 * Math.PI * f1) / SAMPLE_RATE;
    const drop1 = Math.sin(phase1) * Math.min(1, t / 0.006) * Math.exp(-t * 18) * 0.42;

    // Secondary smaller bubble at +80ms
    const t2 = Math.max(0, t - 0.08);
    const f2 = 380 + 540 * Math.min(1, t2 / 0.08) ** 1.5;
    phase2 += (2 * Math.PI * f2) / SAMPLE_RATE;
    const drop2 = t >= 0.08 ? Math.sin(phase2) * Math.min(1, t2 / 0.005) * Math.exp(-t2 * 26) * 0.25 : 0;

    // Soft filtered water shimmer noise
    const white = rng() * 2 - 1;
    const cutoff = 1200 + 1800 * (1 - u);
    const alpha = (1 / SAMPLE_RATE) / (1 / (2 * Math.PI * cutoff) + 1 / SAMPLE_RATE);
    lp += alpha * (white - lp);
    const shimmer = lp * Math.min(1, t / 0.015) * Math.exp(-t * 11) * 0.55;

    out[i] = (drop1 + drop2 + shimmer) * 0.85;
  }
  return out;
}

function synthZap() {
  const n = Math.floor(SAMPLE_RATE * 0.24);
  const out = new Float32Array(n);
  const rng = createRng(7731);
  let phase = 0;
  let lp = 0;
  for (let i = 0; i < n; i++) {
    const t = i / SAMPLE_RATE;
    const u = i / (n - 1);
    // Crisp rising resonant spark (340Hz -> 1350Hz)
    const freq = 340 + 1010 * (1 - (1 - u) ** 2);
    phase += (2 * Math.PI * freq) / SAMPLE_RATE;
    const buzz = (Math.sin(phase) + 0.4 * Math.sin(phase * 3)) * Math.exp(-t * 16);
    // High crackle burst
    const crackleRaw = rng() * 2 - 1;
    const alpha = (1 / SAMPLE_RATE) / (1 / (2 * Math.PI * 3200) + 1 / SAMPLE_RATE);
    lp += alpha * (crackleRaw - lp);
    const crackle = (crackleRaw - lp) * Math.exp(-t * 24) * 0.5;
    out[i] = (buzz * 0.42 + crackle * 0.55) * Math.min(1, t / 0.004) * 0.8;
  }
  return out;
}

function synthThud() {
  const n = Math.floor(SAMPLE_RATE * 0.18);
  const out = new Float32Array(n);
  let phase = 0;
  for (let i = 0; i < n; i++) {
    const t = i / SAMPLE_RATE;
    const freq = 42 + 73 * Math.exp(-t * 24);
    phase += (2 * Math.PI * freq) / SAMPLE_RATE;
    out[i] = Math.sin(phase) * Math.min(1, t / 0.005) * Math.exp(-t * 20) * 0.72;
  }
  return out;
}

function synthHum() {
  const n = Math.floor(SAMPLE_RATE * 0.45);
  const out = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const u = i / (n - 1);
    const t = i / SAMPLE_RATE;
    const env = Math.sin(Math.PI * u) ** 1.6;
    const tone =
      Math.sin(2 * Math.PI * 180 * t) * 0.55 +
      Math.sin(2 * Math.PI * 360 * t) * 0.25 +
      Math.sin(2 * Math.PI * 540 * t) * 0.12;
    out[i] = tone * env * 0.48;
  }
  return out;
}

function main() {
  const args = parseArgs(process.argv);
  const outDir = args.out ? path.resolve(args.out) : path.resolve("public/sfx");
  fs.mkdirSync(outDir, { recursive: true });

  const cues = {
    "whoosh.wav": synthWhoosh(),
    "pop.wav": synthPop(),
    "chime.wav": synthChime(),
    "tick.wav": synthTick(),
    "splash.wav": synthSplash(),
    "zap.wav": synthZap(),
    "thud.wav": synthThud(),
    "hum.wav": synthHum(),
  };

  for (const [filename, samples] of Object.entries(cues)) {
    const wav = encodeWavMono16(samples);
    const dest = path.join(outDir, filename);
    fs.writeFileSync(dest, wav);
    console.log(`Generated ${dest} (${wav.length} bytes)`);
  }
}

main();
