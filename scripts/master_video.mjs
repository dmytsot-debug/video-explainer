#!/usr/bin/env node
/**
 * Two-pass EBU R128 loudness normalization (-14 LUFS, -1.5 dBTP) for final MP4s
 * using Remotion's bundled FFmpeg.
 *
 * Usage:
 *   node scripts/master_video.mjs \
 *     --input runs/demo/out/raw.mp4 \
 *     --output demos/demo-16x9.mp4 \
 *     --remotion-dir runs/demo \
 *     [--lufs -14] [--tp -1.5]
 */

import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";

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

function extractLoudnormJson(stderr) {
  const match = stderr.match(/\{\s*"input_i"[\s\S]*?\}/);
  if (!match) return null;
  try {
    return JSON.parse(match[0]);
  } catch {
    return null;
  }
}

function main() {
  const args = parseArgs(process.argv);
  if (!args.input || !args.output) {
    console.error("Usage: node scripts/master_video.mjs --input <raw.mp4> --output <final.mp4> --remotion-dir <dir>");
    process.exit(1);
  }

  const inputPath = path.resolve(args.input);
  const outputPath = path.resolve(args.output);
  const remotionDir = path.resolve(args["remotion-dir"] || ".");
  const targetI = args.lufs || "-14";
  const targetTP = args.tp || "-1.5";
  const targetLRA = "11";

  if (!fs.existsSync(inputPath)) {
    throw new Error(`Input video not found: ${inputPath}`);
  }
  fs.mkdirSync(path.dirname(outputPath), { recursive: true });

  console.log(`Pass 1: Measuring integrated loudness of ${path.basename(inputPath)}...`);
  const pass1 = runRemotion(remotionDir, [
    "ffmpeg",
    "-i",
    inputPath,
    "-af",
    `loudnorm=I=${targetI}:TP=${targetTP}:LRA=${targetLRA}:print_format=json`,
    "-f",
    "null",
    "-",
  ]);

  const stats = extractLoudnormJson(pass1.stderr || "");

  let audioFilter;
  if (stats && Number.isFinite(parseFloat(stats.input_i))) {
    console.log(
      `  Measured: I=${stats.input_i} LUFS, TP=${stats.input_tp} dBTP, LRA=${stats.input_lra} LU`
    );
    audioFilter = [
      `loudnorm=I=${targetI}`,
      `TP=${targetTP}`,
      `LRA=${targetLRA}`,
      `measured_I=${stats.input_i}`,
      `measured_TP=${stats.input_tp}`,
      `measured_LRA=${stats.input_lra}`,
      `measured_thresh=${stats.input_thresh}`,
      `offset=${stats.target_offset}`,
      `linear=true`,
    ].join(":");
  } else {
    console.warn("Warning: Could not parse Pass 1 loudnorm stats; falling back to single-pass loudnorm.");
    audioFilter = `loudnorm=I=${targetI}:TP=${targetTP}:LRA=${targetLRA}`;
  }

  console.log(`Pass 2: Mastering audio to ${targetI} LUFS / ${targetTP} dBTP -> ${outputPath}`);
  const pass2 = runRemotion(remotionDir, [
    "ffmpeg",
    "-y",
    "-i",
    inputPath,
    "-c:v",
    "copy",
    "-af",
    audioFilter,
    "-c:a",
    "aac",
    "-b:a",
    "192k",
    "-ar",
    "48000",
    "-movflags",
    "+faststart",
    outputPath,
  ]);

  if (pass2.status !== 0) {
    throw new Error(`FFmpeg mastering failed:\n${pass2.stderr || pass2.stdout}`);
  }

  const sizeMb = (fs.statSync(outputPath).size / (1024 * 1024)).toFixed(2);
  console.log(`Mastered video ready: ${outputPath} (${sizeMb} MB)`);
}

main();
