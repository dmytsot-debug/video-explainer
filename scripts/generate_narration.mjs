#!/usr/bin/env node
/**
 * Audio-first narration & word-level alignment script for video-explainer.
 *
 * Reads script.json, synthesizes per-beat narration (Edge-TTS default, or
 * ElevenLabs / OpenAI via --provider), concatenates with exact inter-beat
 * pauses using Remotion's bundled FFmpeg, and emits:
 *   - <out>/narration.mp3
 *   - <out>/timestamps.json  (@remotion/captions Caption[] format)
 *   - <out>/beats.json       (contiguous integer frame ranges per beat)
 *
 * Usage:
 *   node scripts/generate_narration.mjs \
 *     --script runs/demo/script.json \
 *     --out runs/demo/public/narration \
 *     --remotion-dir runs/demo \
 *     [--provider edge|elevenlabs|openai] \
 *     [--voice en-US-AndrewMultilingualNeural] \
 *     [--fps 30]
 */

import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { EdgeTTS } from "@andresaya/edge-tts";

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

function resolveRemotionCli(remotionDir) {
  const pkgPath = path.join(remotionDir, "node_modules", "@remotion", "cli", "package.json");
  if (fs.existsSync(pkgPath)) {
    const pkg = JSON.parse(fs.readFileSync(pkgPath, "utf8"));
    const binRel = typeof pkg.bin === "string" ? pkg.bin : pkg.bin?.remotion;
    if (binRel) {
      return path.join(path.dirname(pkgPath), binRel);
    }
  }
  return null;
}

function runRemotion(remotionDir, args) {
  const cliJs = resolveRemotionCli(remotionDir);
  if (cliJs) {
    return spawnSync(process.execPath, [cliJs, ...args], {
      cwd: remotionDir,
      encoding: "utf8",
      maxBuffer: 25 * 1024 * 1024,
    });
  }
  return spawnSync("npx", ["remotion", ...args], {
    cwd: remotionDir,
    shell: process.platform === "win32",
    encoding: "utf8",
    maxBuffer: 25 * 1024 * 1024,
  });
}

function runRemotionBinary(remotionDir, args) {
  const cliJs = resolveRemotionCli(remotionDir);
  if (cliJs) {
    return spawnSync(process.execPath, [cliJs, ...args], {
      cwd: remotionDir,
      maxBuffer: 50 * 1024 * 1024,
    });
  }
  return spawnSync("npx", ["remotion", ...args], {
    cwd: remotionDir,
    shell: process.platform === "win32",
    maxBuffer: 50 * 1024 * 1024,
  });
}

function buildWordWindowEnergy(totalFrames, fps, captions) {
  const out = new Array(totalFrames).fill(0);
  if (!Array.isArray(captions) || captions.length === 0) return out;
  for (let f = 0; f < totalFrames; f++) {
    const ms = (f / fps) * 1000;
    let peak = 0;
    for (const tok of captions) {
      if (ms >= tok.startMs - 35 && ms <= tok.endMs + 45) {
        const span = Math.max(60, tok.endMs - tok.startMs);
        const norm = Math.max(0, Math.min(1, (ms - tok.startMs) / span));
        const bell = Math.sin(norm * Math.PI);
        peak = Math.max(peak, 0.25 + 0.65 * bell);
      }
    }
    out[f] = Math.round(peak * 1000) / 1000;
  }
  return out;
}

function extractVoiceEnergy(remotionDir, narrationPath, totalFrames, fps, captions) {
  try {
    const sampleRate = 6000;
    const res = runRemotionBinary(remotionDir, [
      "ffmpeg",
      "-v",
      "error",
      "-i",
      narrationPath,
      "-f",
      "f32le",
      "-ac",
      "1",
      "-ar",
      String(sampleRate),
      "pipe:1",
    ]);

    if (res.status !== 0 || !res.stdout || res.stdout.length < 16) {
      console.warn("Voice energy PCM decode unavailable; falling back to word-window envelope.");
      return buildWordWindowEnergy(totalFrames, fps, captions);
    }

    const buf = Buffer.isBuffer(res.stdout) ? res.stdout : Buffer.from(res.stdout);
    const sampleCount = Math.floor(buf.byteLength / 4);
    const samples = new Float32Array(buf.buffer, buf.byteOffset, sampleCount);
    const samplesPerFrame = sampleRate / fps;
    const rawRms = new Float32Array(totalFrames);

    for (let f = 0; f < totalFrames; f++) {
      const start = Math.floor(f * samplesPerFrame);
      const end = Math.min(sampleCount, Math.max(start + 1, Math.floor((f + 1) * samplesPerFrame)));
      let sumSq = 0;
      let count = 0;
      for (let i = start; i < end; i++) {
        const s = samples[i];
        sumSq += s * s;
        count++;
      }
      rawRms[f] = count > 0 ? Math.sqrt(sumSq / count) : 0;
    }

    // Normalize by 98th-percentile active RMS so occasional plosives don't flatten the curve
    const nonZero = Array.from(rawRms).filter((v) => v > 1e-4).sort((a, b) => a - b);
    const refPeak =
      nonZero.length > 0
        ? nonZero[Math.min(nonZero.length - 1, Math.floor(nonZero.length * 0.98))]
        : 1;
    const scale = refPeak > 1e-5 ? 1 / refPeak : 0;

    const energy = new Array(totalFrames);
    for (let f = 0; f < totalFrames; f++) {
      const norm = Math.max(0, Math.min(1, rawRms[f] * scale));
      energy[f] = Math.round(norm * 1000) / 1000;
    }
    return energy;
  } catch (err) {
    console.warn(`Voice energy extraction failed (${err.message}); using word-window fallback.`);
    return buildWordWindowEnergy(totalFrames, fps, captions);
  }
}

function probeDurationMs(remotionDir, audioPath) {
  const res = runRemotion(remotionDir, [
    "ffprobe",
    "-v",
    "error",
    "-show_entries",
    "format=duration",
    "-of",
    "default=noprint_wrappers=1:nokey=1",
    audioPath,
  ]);
  if (res.status !== 0) {
    throw new Error(`ffprobe failed for ${audioPath}: ${res.stderr || res.stdout}`);
  }
  const sec = parseFloat((res.stdout || "").trim());
  if (!Number.isFinite(sec) || sec <= 0) {
    throw new Error(`Invalid duration from ffprobe for ${audioPath}: "${res.stdout}"`);
  }
  return Math.round(sec * 1000);
}

function proportionalWordTimings(text, durationMs) {
  const words = text.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];
  const weights = words.map((w) => Math.max(1, w.replace(/[^a-zA-Z0-9]/g, "").length) + 1.5);
  const totalWeight = weights.reduce((a, b) => a + b, 0);
  const usableMs = Math.max(100, durationMs - 60);
  let cursor = 30;
  return words.map((word, idx) => {
    const slice = (weights[idx] / totalWeight) * usableMs;
    const startMs = Math.round(cursor);
    const endMs = Math.round(idx === words.length - 1 ? durationMs : cursor + slice);
    cursor += slice;
    return { text: word, startMs, endMs: Math.max(startMs + 40, endMs) };
  });
}

async function synthEdge(text, voice) {
  const tts = new EdgeTTS();
  let audioBuffer;
  let boundaries = [];

  if (typeof tts.generate === "function") {
    const result = await tts.generate(text, voice);
    audioBuffer = Buffer.isBuffer(result.audio)
      ? result.audio
      : Buffer.from(result.audio);
    boundaries = result.wordBoundaries || [];
  } else {
    await tts.synthesize(text, voice);
    if (typeof tts.toBuffer === "function") {
      audioBuffer = await tts.toBuffer();
    } else if (typeof tts.toRaw === "function") {
      audioBuffer = Buffer.from(await tts.toRaw());
    } else {
      throw new Error("Unsupported @andresaya/edge-tts API: neither generate() nor toBuffer() found.");
    }
    if (typeof tts.getWordBoundaries === "function") {
      boundaries = tts.getWordBoundaries() || [];
    }
  }

  const words = boundaries
    .map((b) => {
      const rawOffset = Number(b.offset ?? b.start ?? 0);
      const rawDur = Number(b.duration ?? 0);
      // Edge-TTS ticks are 100-ns (1 ms = 10,000 ticks). Detect ms vs ticks safely.
      const isTicks = rawOffset > 100000 || rawDur > 50000;
      const startMs = Math.round(isTicks ? rawOffset / 10000 : rawOffset);
      const durMs = Math.round(isTicks ? rawDur / 10000 : rawDur);
      return {
        text: String(b.text || "").trim(),
        startMs,
        endMs: Math.max(startMs + 40, startMs + durMs),
      };
    })
    .filter((w) => w.text.length > 0);

  return { audioBuffer, words };
}

async function synthElevenLabs(text, voiceId) {
  const apiKey = process.env.ELEVENLABS_API_KEY;
  if (!apiKey) {
    throw new Error("ELEVENLABS_API_KEY environment variable is required for --provider elevenlabs.");
  }
  const voice = voiceId || "JBFqnCBsd6RMkjVDRZzb"; // George (clear narrator)
  const url = `https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(voice)}/with-timestamps`;
  const resp = await fetch(url, {
    method: "POST",
    headers: {
      "xi-api-key": apiKey,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      text,
      model_id: "eleven_multilingual_v2",
      output_format: "mp3_44100_128",
    }),
  });
  if (!resp.ok) {
    throw new Error(`ElevenLabs TTS failed (${resp.status}): ${await resp.text()}`);
  }
  const data = await resp.json();
  const audioBuffer = Buffer.from(data.audio_base64, "base64");

  const alignment = data.alignment || data.normalized_alignment;
  const words = [];
  if (alignment?.characters?.length) {
    const chars = alignment.characters;
    const starts = alignment.character_start_times_seconds;
    const ends = alignment.character_end_times_seconds;
    let buf = "";
    let wordStart = null;
    let wordEnd = null;
    for (let i = 0; i < chars.length; i++) {
      const ch = chars[i];
      if (/\s/.test(ch)) {
        if (buf) {
          words.push({
            text: buf,
            startMs: Math.round(wordStart * 1000),
            endMs: Math.round(wordEnd * 1000),
          });
          buf = "";
          wordStart = null;
          wordEnd = null;
        }
      } else {
        if (wordStart === null) wordStart = starts[i];
        wordEnd = ends[i];
        buf += ch;
      }
    }
    if (buf) {
      words.push({
        text: buf,
        startMs: Math.round(wordStart * 1000),
        endMs: Math.round(wordEnd * 1000),
      });
    }
  }
  return { audioBuffer, words };
}

async function synthOpenAI(text, voice) {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    throw new Error("OPENAI_API_KEY environment variable is required for --provider openai.");
  }
  const resp = await fetch("https://api.openai.com/v1/audio/speech", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: "gpt-4o-mini-tts",
      voice: voice || "ash",
      input: text,
      response_format: "mp3",
    }),
  });
  if (!resp.ok) {
    throw new Error(`OpenAI TTS failed (${resp.status}): ${await resp.text()}`);
  }
  const audioBuffer = Buffer.from(await resp.arrayBuffer());
  return { audioBuffer, words: [] };
}

async function main() {
  const args = parseArgs(process.argv);
  if (!args.script) {
    console.error("Error: --script <path/to/script.json> is required.");
    process.exit(1);
  }

  const scriptPath = path.resolve(args.script);
  const outDir = path.resolve(args.out || path.join(path.dirname(scriptPath), "public/narration"));
  const remotionDir = path.resolve(args["remotion-dir"] || path.dirname(scriptPath));
  const fps = Number(args.fps || 30);

  const script = JSON.parse(fs.readFileSync(scriptPath, "utf8"));
  if (!Array.isArray(script.beats) || script.beats.length === 0) {
    throw new Error("script.json must contain a non-empty beats array.");
  }

  const provider = (args.provider || script.provider || "edge").toLowerCase();
  const voice =
    args.voice ||
    script.voice ||
    (provider === "edge"
      ? "en-US-AndrewMultilingualNeural"
      : provider === "openai"
      ? "ash"
      : "JBFqnCBsd6RMkjVDRZzb");

  fs.mkdirSync(outDir, { recursive: true });

  const tempFiles = [];
  const beatRecords = [];

  console.log(`Synthesizing ${script.beats.length} beats with provider="${provider}" voice="${voice}"...`);

  try {
    for (let i = 0; i < script.beats.length; i++) {
      const beat = script.beats[i];
      const text = String(beat.narration || "").trim();
      if (!text) {
        throw new Error(`Beat "${beat.id}" has empty narration.`);
      }

      let result;
      if (provider === "edge") {
        try {
          result = await synthEdge(text, voice);
        } catch (err) {
          if (voice !== "en-US-AriaNeural") {
            console.warn(`Voice "${voice}" failed (${err.message}); retrying with en-US-AriaNeural...`);
            result = await synthEdge(text, "en-US-AriaNeural");
          } else {
            throw err;
          }
        }
      } else if (provider === "elevenlabs") {
        result = await synthElevenLabs(text, voice);
      } else if (provider === "openai") {
        result = await synthOpenAI(text, voice);
      } else {
        throw new Error(`Unknown provider "${provider}". Supported: edge, elevenlabs, openai.`);
      }

      const clipPath = path.join(outDir, `_beat_${String(i + 1).padStart(2, "0")}.mp3`);
      fs.writeFileSync(clipPath, result.audioBuffer);
      tempFiles.push(clipPath);

      const clipDurationMs = probeDurationMs(remotionDir, clipPath);
      const isLast = i === script.beats.length - 1;
      const pauseAfterMs =
        typeof beat.pauseAfterMs === "number" ? beat.pauseAfterMs : isLast ? 420 : 140;

      const words =
        result.words && result.words.length > 0
          ? result.words
          : proportionalWordTimings(text, clipDurationMs);

      beatRecords.push({
        beat,
        clipPath,
        clipDurationMs,
        pauseAfterMs,
        words,
      });
      console.log(
        `  [${i + 1}/${script.beats.length}] ${beat.id}: ${clipDurationMs}ms (+${pauseAfterMs}ms pause), ${words.length} words`
      );
    }

    // Build FFmpeg concat filter with exact silence pads (48kHz stereo, zero MP3 drift)
    const ffmpegArgs = ["-y"];
    for (const rec of beatRecords) {
      ffmpegArgs.push("-i", rec.clipPath);
    }
    const filterParts = [];
    const concatInputs = [];
    for (let i = 0; i < beatRecords.length; i++) {
      const rec = beatRecords[i];
      const padSec = (rec.pauseAfterMs / 1000).toFixed(3);
      filterParts.push(
        `[${i}:a]aresample=48000,aformat=sample_fmts=fltp:channel_layouts=stereo,apad=pad_dur=${padSec}[a${i}]`
      );
      concatInputs.push(`[a${i}]`);
    }
    filterParts.push(
      `${concatInputs.join("")}concat=n=${beatRecords.length}:v=0:a=1[outa]`
    );

    const narrationPath = path.join(outDir, "narration.mp3");
    ffmpegArgs.push(
      "-filter_complex",
      filterParts.join(";"),
      "-map",
      "[outa]",
      "-c:a",
      "libmp3lame",
      "-b:a",
      "192k",
      "-ar",
      "48000",
      narrationPath
    );

    const concatRes = runRemotion(remotionDir, ["ffmpeg", ...ffmpegArgs]);
    if (concatRes.status !== 0) {
      throw new Error(`FFmpeg concat failed: ${concatRes.stderr || concatRes.stdout}`);
    }

    const totalDurationMs = probeDurationMs(remotionDir, narrationPath);

    // Compute exact cumulative ms & strictly contiguous integer frames
    const captions = [];
    const beatsManifest = [];
    let cursorMs = 0;
    let cursorFrame = 0;

    for (let i = 0; i < beatRecords.length; i++) {
      const rec = beatRecords[i];
      const isLast = i === beatRecords.length - 1;
      const startMs = cursorMs;
      const nominalEndMs = cursorMs + rec.clipDurationMs + rec.pauseAfterMs;
      const endMs = isLast ? Math.max(nominalEndMs, totalDurationMs) : nominalEndMs;

      const startFrame = cursorFrame;
      const endFrame = isLast
        ? Math.max(startFrame + 1, Math.ceil((endMs / 1000) * fps))
        : Math.max(startFrame + 1, Math.round((endMs / 1000) * fps));
      const durationInFrames = endFrame - startFrame;

      const offsetWords = rec.words.map((w) => {
        const wStart = Math.min(endMs, startMs + w.startMs);
        const wEnd = Math.min(endMs, Math.max(wStart + 40, startMs + w.endMs));
        const tokenText = captions.length === 0 ? w.text : ` ${w.text}`;
        captions.push({
          text: tokenText,
          startMs: wStart,
          endMs: wEnd,
          timestampMs: Math.round((wStart + wEnd) / 2),
          confidence: 1,
        });
        return {
          text: w.text,
          startMs: wStart,
          endMs: wEnd,
        };
      });

      beatsManifest.push({
        id: rec.beat.id,
        label: rec.beat.label || rec.beat.id,
        narration: rec.beat.narration,
        sfx: rec.beat.sfx || "whoosh",
        startMs,
        endMs,
        startFrame,
        durationInFrames,
        words: offsetWords,
      });

      cursorMs = endMs;
      cursorFrame = endFrame;
    }

    const energy = extractVoiceEnergy(remotionDir, narrationPath, cursorFrame, fps, captions);

    const manifest = {
      fps,
      totalDurationMs: cursorMs,
      totalFrames: cursorFrame,
      energy,
      beats: beatsManifest,
    };

    fs.writeFileSync(
      path.join(outDir, "timestamps.json"),
      JSON.stringify(captions, null, 2)
    );
    fs.writeFileSync(
      path.join(outDir, "beats.json"),
      JSON.stringify(manifest, null, 2)
    );

    console.log(
      `Done! narration.mp3 (${(cursorMs / 1000).toFixed(2)}s, ${cursorFrame} frames @ ${fps}fps), ${captions.length} caption tokens.`
    );
  } finally {
    for (const f of tempFiles) {
      if (fs.existsSync(f)) {
        fs.unlinkSync(f);
      }
    }
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
