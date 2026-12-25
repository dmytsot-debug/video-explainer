#!/usr/bin/env node
/**
 * Zero-dependency Web Media & Clips Fetcher for video-explainer (V4).
 *
 * Fetches real archival images and video clips from NASA Image & Video Library,
 * Wikimedia Commons, or direct public URLs, downloads them locally for zero
 * render-time network dependency, and updates <out>/manifest.json + <out>/<name>.json.
 *
 * Usage:
 *   node scripts/fetch_media.mjs \
 *     --query "<terms>" \
 *     --source <nasa|wikimedia|url> \
 *     --type <image|video> \
 *     --out <dir> \
 *     --name <slug> \
 *     [--url <directUrl>] \
 *     [--attribution "<credit>"]
 */

import fs from "node:fs";
import path from "node:path";

const USER_AGENT = "VideoExplainerSkill/1.0 (https://github.com/dmytsot-debug/video-explainer; media-fetcher)";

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

function stripHtml(html) {
  if (!html) return "";
  return String(html)
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&quot;/gi, '"')
    .replace(/&#039;|&apos;/gi, "'")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&#(\d+);/g, (_, code) => String.fromCharCode(Number(code)))
    .replace(/\s+/g, " ")
    .trim();
}

function truncateText(text, maxLen = 78) {
  const clean = String(text || "").trim();
  if (clean.length <= maxLen) return clean;
  return `${clean.slice(0, maxLen - 1).trimEnd()}…`;
}

function extFromUrlOrMime(url, contentType, fallbackType) {
  const ct = (contentType || "").toLowerCase().split(";")[0].trim();
  const mimeMap = {
    "image/jpeg": ".jpg",
    "image/jpg": ".jpg",
    "image/png": ".png",
    "image/webp": ".webp",
    "video/mp4": ".mp4",
    "video/webm": ".webm",
    "video/quicktime": ".mov",
  };
  if (mimeMap[ct]) return mimeMap[ct];

  try {
    const pathname = new URL(url).pathname.toLowerCase();
    for (const ext of [".jpg", ".jpeg", ".png", ".webp", ".mp4", ".webm", ".mov"]) {
      if (pathname.endsWith(ext)) {
        return ext === ".jpeg" ? ".jpg" : ext;
      }
    }
  } catch {
    // ignore URL parse error
  }
  return fallbackType === "video" ? ".mp4" : ".jpg";
}

async function fetchJson(url, headers = {}) {
  const resp = await fetch(url, {
    headers: { "User-Agent": USER_AGENT, Accept: "application/json", ...headers },
    redirect: "follow",
  });
  if (!resp.ok) {
    throw new Error(`HTTP ${resp.status} for ${url}: ${(await resp.text()).slice(0, 240)}`);
  }
  return resp.json();
}

async function downloadBinary(url, outDir, name, fallbackType, headers = {}) {
  const resp = await fetch(url, {
    headers: { "User-Agent": USER_AGENT, ...headers },
    redirect: "follow",
  });
  if (!resp.ok) {
    throw new Error(`Failed to download ${url} (HTTP ${resp.status})`);
  }
  const contentType = resp.headers.get("content-type") || "";
  const ext = extFromUrlOrMime(resp.url || url, contentType, fallbackType);
  const fileName = `${name}${ext}`;
  const outPath = path.join(outDir, fileName);
  const arrayBuf = await resp.arrayBuffer();
  const buf = Buffer.from(arrayBuf);
  if (buf.length < 512) {
    throw new Error(`Downloaded file from ${url} is unexpectedly small (${buf.length} bytes).`);
  }
  fs.writeFileSync(outPath, buf);
  return { fileName, outPath, bytes: buf.length, contentType };
}

function pickBestNasaAsset(urls, type) {
  const cleanUrls = (Array.isArray(urls) ? urls : [])
    .filter((u) => typeof u === "string" && u.startsWith("http"))
    .map((u) => u.replace(/^http:\/\//i, "https://"));

  if (type === "video") {
    const prefs = [
      (u) => /~medium\.mp4$/i.test(u),
      (u) => /~small\.mp4$/i.test(u),
      (u) => /~mobile\.mp4$/i.test(u),
      (u) => /~orig\.mp4$/i.test(u),
      (u) => /\.mp4$/i.test(u),
    ];
    for (const pred of prefs) {
      const match = cleanUrls.find(pred);
      if (match) return match;
    }
    return null;
  }

  // Image: prefer high-res JPG/PNG (~large / ~medium / ~orig), skip TIFF/JSON/thumbs
  const isValidImage = (u) => /\.(jpe?g|png|webp)$/i.test(u) && !/~thumb\./i.test(u);
  const prefs = [
    (u) => /~large\.(jpe?g|png)$/i.test(u),
    (u) => /~medium\.(jpe?g|png)$/i.test(u),
    (u) => /~orig\.(jpe?g|png)$/i.test(u),
    isValidImage,
  ];
  for (const pred of prefs) {
    const match = cleanUrls.find(pred);
    if (match) return match;
  }
  return null;
}

async function resolveNasa(query, type, attributionOverride) {
  const searchUrl = `https://images-api.nasa.gov/search?q=${encodeURIComponent(query)}&media_type=${encodeURIComponent(type)}`;
  const data = await fetchJson(searchUrl);
  const items = data?.collection?.items || [];
  if (items.length === 0) {
    throw new Error(`NASA search returned 0 results for query="${query}" type="${type}".`);
  }

  for (const item of items.slice(0, 12)) {
    const meta = item?.data?.[0] || {};
    let assetUrl = null;

    if (item.href) {
      try {
        const assetList = await fetchJson(item.href);
        assetUrl = pickBestNasaAsset(assetList, type);
      } catch {
        // try fallback link below
      }
    }
    if (!assetUrl && type === "image") {
      const linkHref = item?.links?.find((l) => l.render === "image" || /\.(jpe?g|png)$/i.test(l.href || ""))?.href;
      if (linkHref) assetUrl = linkHref.replace(/^http:\/\//i, "https://");
    }

    if (assetUrl) {
      const center = meta.center ? String(meta.center).trim() : "";
      const secondary = meta.secondary_creator ? String(meta.secondary_creator).trim() : "";
      let defaultAttr = "NASA";
      if (secondary && /nasa/i.test(secondary)) {
        defaultAttr = secondary;
      } else if (secondary && center) {
        defaultAttr = `NASA/${center} (${secondary})`;
      } else if (center) {
        defaultAttr = /^nasa/i.test(center) ? center : `NASA/${center}`;
      } else if (secondary) {
        defaultAttr = `NASA / ${secondary}`;
      }

      const nasaId = meta.nasa_id || "";
      const sourceUrl = nasaId
        ? `https://images.nasa.gov/details-${encodeURIComponent(nasaId)}`
        : assetUrl;

      return {
        downloadUrl: assetUrl,
        title: String(meta.title || query).trim(),
        attribution: truncateText(attributionOverride || defaultAttr),
        sourceUrl,
      };
    }
  }

  throw new Error(`No downloadable ${type} asset found in top NASA results for "${query}".`);
}

async function resolveWikimedia(query, type, attributionOverride) {
  const searchTerms = type === "video" ? `${query} filetype:video` : query;
  const apiUrl =
    "https://commons.wikimedia.org/w/api.php" +
    `?action=query&generator=search&gsrnamespace=6&gsrsearch=${encodeURIComponent(searchTerms)}` +
    "&gsrlimit=15&prop=imageinfo&iiprop=url|extmetadata|mime|size&iiurlwidth=1920&format=json";

  const data = await fetchJson(apiUrl);
  const pagesObj = data?.query?.pages || {};
  const pages = Object.values(pagesObj).sort((a, b) => (a.index ?? 999) - (b.index ?? 999));

  if (pages.length === 0) {
    throw new Error(`Wikimedia Commons returned 0 results for query="${query}".`);
  }

  const allowedImageMimes = new Set(["image/jpeg", "image/png", "image/webp"]);
  const allowedVideoMimes = new Set(["video/mp4"]);

  for (const page of pages) {
    const info = page?.imageinfo?.[0];
    if (!info) continue;
    const mime = String(info.mime || "").toLowerCase();

    if (type === "image") {
      if (!allowedImageMimes.has(mime)) continue;
      // Skip tiny icons or thumbnails
      if ((info.width && info.width < 480) || (info.height && info.height < 300)) continue;
    } else {
      if (!allowedVideoMimes.has(mime)) continue;
    }

    const downloadUrl = type === "image" ? info.thumburl || info.url : info.url;
    if (!downloadUrl) continue;

    const extMeta = info.extmetadata || {};
    const artist = stripHtml(extMeta.Artist?.value || extMeta.Credit?.value || "");
    const license = stripHtml(extMeta.LicenseShortName?.value || extMeta.UsageTerms?.value || "");
    const titleRaw = stripHtml(extMeta.ObjectName?.value || page.title || query).replace(/^File:/i, "");

    let defaultAttr = "Wikimedia Commons";
    if (artist && license) {
      defaultAttr = `${truncateText(artist, 42)} (${license}, Wikimedia)`;
    } else if (artist) {
      defaultAttr = `${truncateText(artist, 50)} (Wikimedia Commons)`;
    } else if (license) {
      defaultAttr = `Wikimedia Commons (${license})`;
    }

    return {
      downloadUrl,
      title: truncateText(titleRaw, 100),
      attribution: truncateText(attributionOverride || defaultAttr),
      sourceUrl: info.descriptionurl || info.url,
    };
  }

  throw new Error(
    `No valid ${type === "image" ? "JPEG/PNG/WebP" : "MP4"} asset found in top Wikimedia results for "${query}".`
  );
}

function updateManifest(outDir, slug, record) {
  const manifestPath = path.join(outDir, "manifest.json");
  let manifest = { updatedAt: new Date().toISOString(), items: {} };
  if (fs.existsSync(manifestPath)) {
    try {
      const parsed = JSON.parse(fs.readFileSync(manifestPath, "utf8"));
      if (parsed && typeof parsed === "object" && parsed.items && typeof parsed.items === "object") {
        manifest = parsed;
      }
    } catch {
      // recreate clean manifest if unreadable
    }
  }
  manifest.updatedAt = new Date().toISOString();
  manifest.items[slug] = record;
  fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2));
}

async function main() {
  const args = parseArgs(process.argv);
  const source = String(args.source || "").toLowerCase();
  const type = String(args.type || "image").toLowerCase();
  const outDir = args.out ? path.resolve(args.out) : "";
  const name = String(args.name || "")
    .trim()
    .replace(/[^a-zA-Z0-9_-]/g, "-");
  const query = args.query ? String(args.query).trim() : "";
  const directUrl = args.url ? String(args.url).trim() : "";
  const attributionArg = args.attribution ? String(args.attribution).trim() : "";

  if (!source || !["nasa", "wikimedia", "url"].includes(source)) {
    console.error("Error: --source <nasa|wikimedia|url> is required.");
    process.exit(1);
  }
  if (!["image", "video"].includes(type)) {
    console.error("Error: --type must be 'image' or 'video'.");
    process.exit(1);
  }
  if (!outDir || !name) {
    console.error("Error: --out <dir> and --name <slug> are required.");
    process.exit(1);
  }
  if (source === "url" && !directUrl) {
    console.error("Error: --url <directUrl> is required when --source url.");
    process.exit(1);
  }
  if (source !== "url" && !query) {
    console.error("Error: --query \"<terms>\" is required when --source is nasa or wikimedia.");
    process.exit(1);
  }

  fs.mkdirSync(outDir, { recursive: true });

  let resolved;
  if (source === "nasa") {
    resolved = await resolveNasa(query, type, attributionArg);
  } else if (source === "wikimedia") {
    resolved = await resolveWikimedia(query, type, attributionArg);
  } else {
    let hostAttr = "Public Media";
    try {
      hostAttr = new URL(directUrl).hostname.replace(/^www\./, "");
    } catch {
      // keep default
    }
    resolved = {
      downloadUrl: directUrl,
      title: query || name,
      attribution: truncateText(attributionArg || hostAttr),
      sourceUrl: directUrl,
    };
  }

  const dl = await downloadBinary(resolved.downloadUrl, outDir, name, type);

  const metadata = {
    file: dl.fileName,
    type,
    title: resolved.title,
    attribution: resolved.attribution,
    sourceUrl: resolved.sourceUrl,
  };

  fs.writeFileSync(path.join(outDir, `${name}.json`), JSON.stringify(metadata, null, 2));
  updateManifest(outDir, name, metadata);

  console.log(
    `Fetched [${source}/${type}] -> ${dl.fileName} (${(dl.bytes / 1024).toFixed(1)} KB) | Source: ${metadata.attribution}`
  );
}

main().catch((err) => {
  console.error(`fetch_media error: ${err.message}`);
  process.exit(1);
});
