#!/usr/bin/env node
/**
 * Fast single-bundle QA keyframe renderer + pure-Node PNG contact sheet stitcher.
 * Bundles the Remotion project ONCE via @remotion/bundler + @remotion/renderer
 * and reuses one browser instance across all shots (with CLI fallback).
 *
 * Usage:
 *   node scripts/render_qa_frames.mjs \
 *     --project runs/demo \
 *     --composition ExplainerLandscape \
 *     --out runs/demo/qa/landscape \
 *     [--scale 0.42]
 */

import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";
import { createRequire } from "node:module";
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

function resolveRemotionCli(projectDir) {
  const pkgPath = path.join(projectDir, "node_modules", "@remotion", "cli", "package.json");
  if (fs.existsSync(pkgPath)) {
    const pkg = JSON.parse(fs.readFileSync(pkgPath, "utf8"));
    const binRel = typeof pkg.bin === "string" ? pkg.bin : pkg.bin?.remotion;
    if (binRel) {
      return path.join(path.dirname(pkgPath), binRel);
    }
  }
  return null;
}

function runRemotionCli(projectDir, args) {
  const cliJs = resolveRemotionCli(projectDir);
  if (cliJs) {
    return spawnSync(process.execPath, [cliJs, ...args], {
      cwd: projectDir,
      encoding: "utf8",
      maxBuffer: 25 * 1024 * 1024,
    });
  }
  return spawnSync("npx", ["remotion", ...args], {
    cwd: projectDir,
    shell: process.platform === "win32",
    encoding: "utf8",
    maxBuffer: 25 * 1024 * 1024,
  });
}

// --- Pure-Node PNG decoder/encoder for 8-bit RGB/RGBA contact sheets ---
const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[n] = c >>> 0;
  }
  return table;
})();

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function paeth(a, b, c) {
  const p = a + b - c;
  const pa = Math.abs(p - a);
  const pb = Math.abs(p - b);
  const pc = Math.abs(p - c);
  if (pa <= pb && pa <= pc) return a;
  return pb <= pc ? b : c;
}

function decodePng(buf) {
  let offset = 8;
  let width = 0;
  let height = 0;
  let bitDepth = 8;
  let colorType = 6;
  const idatChunks = [];

  while (offset < buf.length) {
    const length = buf.readUInt32BE(offset);
    const type = buf.toString("ascii", offset + 4, offset + 8);
    const data = buf.subarray(offset + 8, offset + 8 + length);
    offset += 12 + length;

    if (type === "IHDR") {
      width = data.readUInt32BE(0);
      height = data.readUInt32BE(4);
      bitDepth = data[8];
      colorType = data[9];
    } else if (type === "IDAT") {
      idatChunks.push(data);
    } else if (type === "IEND") {
      break;
    }
  }

  if (bitDepth !== 8 || (colorType !== 2 && colorType !== 6)) {
    throw new Error(`Unsupported PNG format (bitDepth=${bitDepth}, colorType=${colorType})`);
  }

  const bpp = colorType === 6 ? 4 : 3;
  const stride = width * bpp;
  const raw = zlib.inflateSync(Buffer.concat(idatChunks));
  const recon = Buffer.alloc(height * stride);

  for (let y = 0; y < height; y++) {
    const filter = raw[y * (stride + 1)];
    const rowStart = y * (stride + 1) + 1;
    const outStart = y * stride;
    for (let x = 0; x < stride; x++) {
      const val = raw[rowStart + x];
      const a = x >= bpp ? recon[outStart + x - bpp] : 0;
      const b = y > 0 ? recon[outStart - stride + x] : 0;
      const c = x >= bpp && y > 0 ? recon[outStart - stride + x - bpp] : 0;
      let u = val;
      if (filter === 1) u = (val + a) & 0xff;
      else if (filter === 2) u = (val + b) & 0xff;
      else if (filter === 3) u = (val + ((a + b) >> 1)) & 0xff;
      else if (filter === 4) u = (val + paeth(a, b, c)) & 0xff;
      recon[outStart + x] = u;
    }
  }

  const rgba = Buffer.alloc(width * height * 4);
  if (bpp === 4) {
    recon.copy(rgba);
  } else {
    for (let i = 0, j = 0; i < recon.length; i += 3, j += 4) {
      rgba[j] = recon[i];
      rgba[j + 1] = recon[i + 1];
      rgba[j + 2] = recon[i + 2];
      rgba[j + 3] = 255;
    }
  }
  return { width, height, rgba };
}

function makeChunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, "ascii");
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
  return Buffer.concat([len, typeBuf, data, crcBuf]);
}

function encodePngRgba(width, height, rgba) {
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const stride = width * 4;
  const raw = Buffer.alloc(height * (stride + 1));
  for (let y = 0; y < height; y++) {
    raw[y * (stride + 1)] = 0;
    rgba.copy(raw, y * (stride + 1) + 1, y * stride, (y + 1) * stride);
  }
  const idat = zlib.deflateSync(raw, { level: 6 });

  return Buffer.concat([
    sig,
    makeChunk("IHDR", ihdr),
    makeChunk("IDAT", idat),
    makeChunk("IEND", Buffer.alloc(0)),
  ]);
}

function stitchContactSheet(pngPaths, outPath, cols) {
  const images = pngPaths.map((p) => decodePng(fs.readFileSync(p)));
  const cellW = images[0].width;
  const cellH = images[0].height;
  const rows = Math.ceil(images.length / cols);
  const pad = 14;

  const sheetW = cols * cellW + (cols + 1) * pad;
  const sheetH = rows * cellH + (rows + 1) * pad;
  const rgba = Buffer.alloc(sheetW * sheetH * 4);

  for (let i = 0; i < rgba.length; i += 4) {
    rgba[i] = 15;
    rgba[i + 1] = 23;
    rgba[i + 2] = 42;
    rgba[i + 3] = 255;
  }

  for (let idx = 0; idx < images.length; idx++) {
    const img = images[idx];
    const col = idx % cols;
    const row = Math.floor(idx / cols);
    const dstX = pad + col * (cellW + pad);
    const dstY = pad + row * (cellH + pad);

    for (let y = 0; y < Math.min(cellH, img.height); y++) {
      const srcOffset = y * img.width * 4;
      const dstOffset = ((dstY + y) * sheetW + dstX) * 4;
      img.rgba.copy(rgba, dstOffset, srcOffset, srcOffset + Math.min(cellW, img.width) * 4);
    }
  }

  fs.writeFileSync(outPath, encodePngRgba(sheetW, sheetH, rgba));
}

async function renderFastSingleBundle(projectDir, compositionId, targets, scale) {
  const projectRequire = createRequire(path.join(projectDir, "package.json"));
  const { bundle } = projectRequire("@remotion/bundler");
  const { selectComposition, openBrowser, renderStill } = projectRequire("@remotion/renderer");

  console.log("Bundling project once for fast QA still capture...");
  const serveUrl = await bundle({
    entryPoint: path.join(projectDir, "src", "index.ts"),
    publicDir: path.join(projectDir, "public"),
  });

  let glBackend = "angle";
  let browser;
  try {
    browser = await openBrowser("chrome", { chromiumOptions: { gl: glBackend } });
  } catch (err) {
    console.warn(`ANGLE WebGL browser launch failed (${err.message}); retrying with swiftshader...`);
    glBackend = "swiftshader";
    browser = await openBrowser("chrome", { chromiumOptions: { gl: glBackend } });
  }

  try {
    const comp = await selectComposition({
      serveUrl,
      id: compositionId,
      puppeteerInstance: browser,
      chromiumOptions: { gl: glBackend },
    });

    for (let i = 0; i < targets.length; i++) {
      const t = targets[i];
      await renderStill({
        composition: comp,
        serveUrl,
        output: t.outFile,
        frame: t.frame,
        scale,
        imageFormat: "png",
        puppeteerInstance: browser,
        chromiumOptions: { gl: glBackend },
      });
      console.log(`  [${i + 1}/${targets.length}] ${t.id} @ frame ${t.frame} (${t.timeSec}s) -> ${path.basename(t.outFile)}`);
    }
  } finally {
    await browser.close({ silent: true });
  }
}

function renderViaCliFallback(projectDir, compositionId, targets, scale) {
  for (let i = 0; i < targets.length; i++) {
    const t = targets[i];
    const res = runRemotionCli(projectDir, [
      "still",
      "src/index.ts",
      compositionId,
      t.outFile,
      `--frame=${t.frame}`,
      `--scale=${scale}`,
      "--gl=angle",
      "--overwrite",
    ]);
    if (res.status !== 0) {
      throw new Error(
        `remotion still failed on "${t.id}" (frame ${t.frame}):\n${res.stderr || res.stdout}`
      );
    }
    console.log(`  [${i + 1}/${targets.length}] ${t.id} @ frame ${t.frame} (${t.timeSec}s) -> ${path.basename(t.outFile)}`);
  }
}

async function main() {
  const args = parseArgs(process.argv);
  const projectDir = path.resolve(args.project || ".");
  const composition = args.composition || "ExplainerLandscape";
  const outDir = path.resolve(args.out || path.join(projectDir, "qa", composition.toLowerCase()));

  const beatsPath = path.join(projectDir, "public", "narration", "beats.json");
  if (!fs.existsSync(beatsPath)) {
    throw new Error(`beats.json not found at ${beatsPath}. Run generate_narration.mjs first.`);
  }

  const manifest = JSON.parse(fs.readFileSync(beatsPath, "utf8"));
  const beats = manifest.beats || [];
  const fps = manifest.fps || 30;
  if (beats.length === 0) {
    throw new Error("beats.json contains no beats.");
  }

  const scale = Number(args.scale || (beats.length > 8 ? 0.42 : 0.5));
  const cols = Number(args.cols || (beats.length > 8 ? 4 : beats.length <= 4 ? 2 : 3));

  fs.mkdirSync(outDir, { recursive: true });

  const targets = beats.map((beat, i) => {
    const frame = Math.min(
      beat.startFrame + beat.durationInFrames - 1,
      Math.round(beat.startFrame + beat.durationInFrames * 0.55)
    );
    return {
      id: beat.id,
      frame,
      timeSec: (frame / fps).toFixed(1),
      outFile: path.join(outDir, `${String(i + 1).padStart(2, "0")}-${beat.id}.png`),
    };
  });

  console.log(`Rendering ${targets.length} QA keyframes for ${composition} (scale=${scale})...`);

  try {
    await renderFastSingleBundle(projectDir, composition, targets, scale);
  } catch (err) {
    console.warn(`Fast single-bundle capture unavailable (${err.message}); falling back to Remotion CLI...`);
    renderViaCliFallback(projectDir, composition, targets, scale);
  }

  const contactSheetPath = path.join(outDir, "qa-contact-sheet.png");
  try {
    stitchContactSheet(
      targets.map((t) => t.outFile),
      contactSheetPath,
      cols
    );
    console.log(`Contact sheet saved: ${contactSheetPath}`);
  } catch (err) {
    console.warn(`Warning: contact sheet stitching failed (${err.message}). Individual PNGs are in ${outDir}.`);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
