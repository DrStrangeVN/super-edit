#!/usr/bin/env node
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { probeSource } from "./probe-source.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const SKILL_ROOT = path.join(ROOT, "skills/super-edit");
const CATALOG_PATH = path.join(SKILL_ROOT, "companions/recommender/catalog.json");

function normalize(str) {
  return String(str || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/[^a-z0-9:\s/-]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function parseArgs(argv) {
  const opts = {
    source: "",
    query: "",
    preset: "",
    platform: "auto",
    json: false,
    list: false,
    selfTest: false,
    help: false,
  };

  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--source" || a === "-s") opts.source = argv[++i] || "";
    else if (a === "--query" || a === "-q") opts.query = argv[++i] || "";
    else if (a === "--preset" || a === "-p") opts.preset = argv[++i] || "";
    else if (a === "--platform") opts.platform = (argv[++i] || "auto").toLowerCase();
    else if (a === "--json") opts.json = true;
    else if (a === "--list") opts.list = true;
    else if (a === "--self-test") opts.selfTest = true;
    else if (a === "--help" || a === "-h") opts.help = true;
    else if (!a.startsWith("-") && !opts.query) opts.query = a;
  }
  return opts;
}

function inferPlatform(queryNorm, explicitPlatform, sourceProfile) {
  if (explicitPlatform && explicitPlatform !== "auto") return explicitPlatform;
  if (/\b(tiktok|douyin)\b/.test(queryNorm)) return "tiktok";
  if (/\b(reels|instagram|ig)\b/.test(queryNorm)) return "reels";
  if (/\b(shorts)\b/.test(queryNorm)) return "shorts";
  if (/\b(podcast)\b/.test(queryNorm)) return "podcast";
  if (/\b(youtube|yt)\b/.test(queryNorm)) return "youtube";
  if (sourceProfile?.orientation === "portrait") return "tiktok";
  return "auto";
}

function scoreArchetype(arch, queryNorm, platform, sourceProfile) {
  let score = 0;
  const matchedKeywords = [];

  for (const kw of arch.keywords || []) {
    const kwNorm = normalize(kw);
    if (!kwNorm) continue;
    const escaped = kwNorm.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const wholeWordRe = new RegExp(`(?:^|\\s)${escaped}(?:$|\\s)`);
    if (wholeWordRe.test(queryNorm)) {
      const weight = kwNorm.includes(" ") ? 7 : 4;
      score += weight;
      matchedKeywords.push(kw);
    } else if (kwNorm.length >= 4 && queryNorm.includes(kwNorm)) {
      score += 2;
      matchedKeywords.push(kw);
    }
  }

  if (platform !== "auto" && (arch.platforms || []).includes(platform)) {
    score += 3;
  }

  if (sourceProfile) {
    if (arch.id === sourceProfile.detectedArchetype) {
      score += queryNorm ? 5 : 20;
    }
    if (sourceProfile.isHdrOrLog && arch.id === "color-grade-log-hdr") {
      score += 4;
    }
    if (sourceProfile.clipCount >= 4 && arch.id === "event-broll-montage") {
      score += 6;
    }
  }

  return { score, matchedKeywords };
}

export function recommend(catalog, opts = {}) {
  let sourceProfile = opts.sourceProfile || null;
  if (!sourceProfile && opts.source) {
    sourceProfile = probeSource(opts.source);
  }

  const queryNorm = normalize(opts.query);
  const platform = inferPlatform(queryNorm, opts.platform, sourceProfile);

  let chosen = null;
  let scoreInfo = { score: 0, matchedKeywords: [] };

  if (opts.preset) {
    if (!catalog.presets[opts.preset]) {
      throw new Error(`Unknown preset "${opts.preset}". Run with --list to see valid IDs.`);
    }
    const matchingArchs = catalog.archetypes.filter((a) => a.primaryPreset === opts.preset);
    if (matchingArchs.length > 0) {
      const ranked = matchingArchs
        .map((arch) => ({ arch, ...scoreArchetype(arch, queryNorm, platform, sourceProfile) }))
        .sort((a, b) => b.score - a.score);
      chosen = ranked[0].arch;
      scoreInfo = { score: Math.max(ranked[0].score, 50), matchedKeywords: ranked[0].matchedKeywords };
    }
  }

  if (!chosen) {
    const ranked = catalog.archetypes
      .map((arch) => ({ arch, ...scoreArchetype(arch, queryNorm, platform, sourceProfile) }))
      .sort((a, b) => b.score - a.score);

    chosen = ranked[0].arch;
    scoreInfo = { score: ranked[0].score, matchedKeywords: ranked[0].matchedKeywords };

    if (scoreInfo.score <= 2 && !queryNorm && !sourceProfile) {
      chosen = catalog.archetypes.find((a) => a.id === "talking-head-jumpcut-polish") || chosen;
    }
  }

  const presetId = opts.preset || chosen.primaryPreset;
  const preset = catalog.presets[presetId];

  const extraCompanions = [];
  if (sourceProfile?.isHdrOrLog) {
    extraCompanions.push("companions/audio-color-mastering/SKILL.md");
  }
  if (sourceProfile?.silenceRatio >= 0.18 || sourceProfile) {
    extraCompanions.push("companions/source-profiler/SKILL.md");
  }

  const readFirst = [...new Set(["overrides/preferences.md", preset.file, ...(chosen.templateRefs || []), ...extraCompanions])];

  return {
    query: opts.query || "",
    platform,
    sourceProfile: sourceProfile
      ? {
          sourcePath: sourceProfile.sourcePath,
          clipCount: sourceProfile.clipCount,
          durationSec: sourceProfile.totalDurationSec,
          resolution: sourceProfile.width && sourceProfile.height ? `${sourceProfile.width}x${sourceProfile.height}` : "audio-only",
          orientation: sourceProfile.orientation,
          isHdrOrLog: sourceProfile.isHdrOrLog,
          silenceRatio: sourceProfile.silenceRatio,
          meanVolumeDb: sourceProfile.meanVolumeDb,
          needsLoudnorm: sourceProfile.needsLoudnorm,
          detectedArchetype: sourceProfile.detectedArchetype,
        }
      : null,
    archetype: {
      id: chosen.id,
      title: chosen.title,
      confidenceScore: scoreInfo.score,
      matchedKeywords: scoreInfo.matchedKeywords,
    },
    primaryPreset: {
      id: presetId,
      ...preset,
    },
    readFirst,
    engineRefs: chosen.engineRefs,
    pipelineSteps: chosen.pipelineSteps || [],
    rules: chosen.rules || [],
  };
}

function printHuman(res) {
  console.log("=== super-edit Recommendation ===");
  if (res.query) console.log(`Query:       ${res.query}`);
  if (res.sourceProfile) {
    console.log(
      `Source:      ${res.sourceProfile.resolution} (${res.sourceProfile.orientation}), dur=${res.sourceProfile.durationSec}s, silence=${Math.round(res.sourceProfile.silenceRatio * 100)}%, HDR/Log=${res.sourceProfile.isHdrOrLog}`
    );
  }
  console.log(`Platform:    ${res.platform}`);
  console.log(`Archetype:   ${res.archetype.title} (${res.archetype.id})`);
  if (res.archetype.matchedKeywords.length > 0) {
    console.log(`Matched:     ${res.archetype.matchedKeywords.join(", ")}`);
  }
  console.log(`Preset:      ${res.primaryPreset.name} -> ${res.primaryPreset.file}`);
  console.log(`Spec Note:   ${res.primaryPreset.styleNote}`);
  console.log("");
  console.log("Read Only These Files (Progressive Disclosure):");
  for (const f of res.readFirst) console.log(`  - ${f}`);
  for (const f of res.engineRefs) console.log(`  - ${f}`);
  if (res.pipelineSteps.length > 0) {
    console.log("");
    console.log("Recommended Pipeline:");
    for (const s of res.pipelineSteps) console.log(`  $ ${s}`);
  }
  console.log("");
  console.log("Post-Production Rules:");
  for (const r of res.rules) console.log(`  * ${r}`);
}

function runSelfTest(catalog) {
  const errors = [];
  for (const [id, p] of Object.entries(catalog.presets)) {
    const fp = path.join(SKILL_ROOT, p.file);
    if (!fs.existsSync(fp)) errors.push(`Missing preset file for "${id}": ${p.file}`);
  }
  for (const a of catalog.archetypes) {
    for (const ref of [...(a.templateRefs || []), ...(a.engineRefs || [])]) {
      if (!fs.existsSync(path.join(SKILL_ROOT, ref))) {
        errors.push(`Archetype "${a.id}" references missing file: ${ref}`);
      }
    }
  }

  const probes = [
    { query: "cắt video quay nói chuyện bỏ khoảng lặng", expect: "talking-head-jumpcut-polish" },
    { query: "edit video tiktok dọc 9:16 thêm phụ đề kiểu hormozi", expect: "viral-shorts-captions" },
    { query: "từ video livestream dài tách thành nhiều clip ngắn viral", expect: "longform-to-shorts-repurpose" },
    { query: "dựng podcast phỏng vấn hai mic", expect: "podcast-multicam-edit" },
    { query: "làm đẹp video quay màn hình demo app saas phóng to con trỏ", expect: "screen-recording-polish" },
    { query: "ghép nhiều clip B-roll du lịch thành video recap theo nhạc", expect: "event-broll-montage" },
    { query: "cắt video review sản phẩm bán hàng shopee video tiktok shop", expect: "ecommerce-ugc-ad-cut" },
    { query: "tạo phụ đề tiếng việt srt ass cho video", expect: "vietnamese-subtitles-karaoke" },
    { query: "dịch video và lồng tiếng thuyết minh đa ngôn ngữ", expect: "ai-dubbing-translation" },
    { query: "lọc ồn âm thanh chuẩn loudness lufs và duck nhạc nền", expect: "audio-mastering-denoise" },
    { query: "chỉnh màu apple log sang rec709 bằng lut", expect: "color-grade-log-hdr" },
    { query: "xuất draft capcut jianying từ danh sách cắt", expect: "capcut-jianying-draft" },
    { query: "xuất timeline fcpxml cho final cut và davinci resolve", expect: "nle-fcpxml-resolve-export" },
    { query: "nén nhỏ dung lượng mov sang mp4 giữ nguyên nét", expect: "lossless-trim-compress-format" },
  ];

  for (const p of probes) {
    const out = recommend(catalog, p);
    if (out.archetype.id !== p.expect) {
      errors.push(`Probe "${p.query}" expected "${p.expect}", got "${out.archetype.id}"`);
    }
  }

  // Test source-profile + recommender integration with synthetic 9:16 vertical clip
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "super-edit-rec-test-"));
  const vClip = path.join(tmpDir, "short_clip.mp4");
  try {
    execFileSync(
      "ffmpeg",
      [
        "-y",
        "-f",
        "lavfi",
        "-i",
        "color=c=#111111:s=720x1280:r=30:d=2",
        "-f",
        "lavfi",
        "-i",
        "sine=frequency=440:sample_rate=44100:duration=2",
        "-c:v",
        "libx264",
        "-preset",
        "ultrafast",
        "-pix_fmt",
        "yuv420p",
        "-c:a",
        "aac",
        vClip,
      ],
      { stdio: ["ignore", "pipe", "pipe"] }
    );
    const outSrc = recommend(catalog, { source: vClip });
    if (outSrc.archetype.id !== "viral-shorts-captions") {
      errors.push(`Source-profile test expected viral-shorts-captions, got ${outSrc.archetype.id}`);
    }
    if (outSrc.sourceProfile?.orientation !== "portrait") {
      errors.push(`Expected portrait sourceProfile, got ${outSrc.sourceProfile?.orientation}`);
    }
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }

  if (errors.length > 0) {
    console.error("Recommender self-test failed:");
    for (const e of errors) console.error(`  - ${e}`);
    process.exit(1);
  }
  console.log(
    `Recommender self-test passed: ${Object.keys(catalog.presets).length} presets, ${catalog.archetypes.length} archetypes, ${probes.length} text probes + source-probe routing verified.`
  );
}

const isEntry = process.argv[1] && path.resolve(process.argv[1]) === path.resolve(new URL(import.meta.url).pathname);
if (isEntry) {
  const opts = parseArgs(process.argv.slice(2));
  if (opts.help) {
    console.log(
      "Usage: super-edit-recommend [--source <file|dir>] [--query \"...\"] [--preset <id>] [--platform tiktok|youtube|reels|shorts|podcast|web|auto] [--json] [--list] [--self-test]"
    );
    process.exit(0);
  }

  const catalog = JSON.parse(fs.readFileSync(CATALOG_PATH, "utf8"));

  if (opts.selfTest) {
    runSelfTest(catalog);
  } else if (opts.list) {
    console.log(`=== Edit Presets (${Object.keys(catalog.presets).length}) ===`);
    for (const [id, p] of Object.entries(catalog.presets)) {
      console.log(`  - ${id.padEnd(24)} ${p.name} [${p.formatDefault}, ${p.lufsTarget} LUFS]`);
    }
    console.log(`\n=== Editing Archetypes (${catalog.archetypes.length}) ===`);
    for (const a of catalog.archetypes) {
      console.log(`  - ${a.id.padEnd(32)} -> ${a.primaryPreset} [${a.platforms.join(", ")}]`);
    }
  } else {
    const res = recommend(catalog, opts);
    if (opts.json) console.log(JSON.stringify(res, null, 2));
    else printHuman(res);
  }
}
