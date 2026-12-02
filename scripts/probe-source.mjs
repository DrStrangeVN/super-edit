#!/usr/bin/env node
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const MEDIA_EXTS = new Set([
  ".mp4",
  ".mov",
  ".mkv",
  ".m4v",
  ".webm",
  ".avi",
  ".ts",
  ".mts",
  ".wav",
  ".mp3",
  ".m4a",
  ".aac",
  ".flac",
]);

const VIDEO_EXTS = new Set([".mp4", ".mov", ".mkv", ".m4v", ".webm", ".avi", ".ts", ".mts"]);

function parseArgs(argv) {
  const opts = {
    target: "",
    json: false,
    silenceDb: -35,
    silenceMin: 0.4,
    skipAudioScan: false,
    selfTest: false,
    help: false,
  };

  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--json") opts.json = true;
    else if (a === "--skip-audio-scan") opts.skipAudioScan = true;
    else if (a === "--self-test") opts.selfTest = true;
    else if (a === "--silence-db") opts.silenceDb = Number(argv[++i]);
    else if (a === "--silence-min") opts.silenceMin = Number(argv[++i]);
    else if (a === "--help" || a === "-h") opts.help = true;
    else if (!a.startsWith("-") && !opts.target) opts.target = a;
  }
  return opts;
}

function collectMediaFiles(rootPath, depth = 0, maxDepth = 2, acc = []) {
  if (!fs.existsSync(rootPath)) return acc;
  const st = fs.statSync(rootPath);
  if (st.isFile()) {
    if (MEDIA_EXTS.has(path.extname(rootPath).toLowerCase())) acc.push(rootPath);
    return acc;
  }
  if (!st.isDirectory() || depth > maxDepth) return acc;
  const entries = fs.readdirSync(rootPath, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name));
  for (const ent of entries) {
    if (ent.name.startsWith(".") || ent.name === "node_modules") continue;
    const full = path.join(rootPath, ent.name);
    if (ent.isFile()) {
      if (MEDIA_EXTS.has(path.extname(ent.name).toLowerCase())) acc.push(full);
    } else if (ent.isDirectory() && depth < maxDepth) {
      collectMediaFiles(full, depth + 1, maxDepth, acc);
    }
  }
  return acc;
}

function parseFps(rateStr) {
  if (!rateStr || rateStr === "0/0") return null;
  const parts = String(rateStr).split("/");
  if (parts.length === 2) {
    const num = Number(parts[0]);
    const den = Number(parts[1]);
    return den > 0 ? Math.round((num / den) * 100) / 100 : null;
  }
  const n = Number(rateStr);
  return Number.isFinite(n) ? n : null;
}

function classifyAspect(width, height) {
  if (!width || !height) return { aspectRatio: "audio-only", orientation: "audio" };
  const r = width / height;
  if (Math.abs(r - 16 / 9) < 0.08) return { aspectRatio: "16:9", orientation: "landscape" };
  if (Math.abs(r - 9 / 16) < 0.08) return { aspectRatio: "9:16", orientation: "portrait" };
  if (Math.abs(r - 4 / 5) < 0.08) return { aspectRatio: "4:5", orientation: "portrait" };
  if (Math.abs(r - 1) < 0.08) return { aspectRatio: "1:1", orientation: "square" };
  return {
    aspectRatio: `${width}:${height}`,
    orientation: r > 1.05 ? "landscape" : r < 0.95 ? "portrait" : "square",
  };
}

function probeSingleFile(filePath, opts = {}) {
  const silenceDb = Number.isFinite(opts.silenceDb) ? opts.silenceDb : -35;
  const silenceMin = Number.isFinite(opts.silenceMin) ? opts.silenceMin : 0.4;

  const rawJson = execFileSync(
    "ffprobe",
    ["-v", "quiet", "-print_format", "json", "-show_format", "-show_streams", filePath],
    { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] }
  );
  const data = JSON.parse(rawJson);
  const streams = Array.isArray(data.streams) ? data.streams : [];
  const fmt = data.format || {};

  const vStream = streams.find((s) => s.codec_type === "video" && s.disposition?.attached_pic !== 1) || null;
  const aStreams = streams.filter((s) => s.codec_type === "audio");
  const primaryAudio = aStreams[0] || null;

  const durationSec = fmt.duration ? Math.round(Number(fmt.duration) * 100) / 100 : 0;
  const sizeBytes = fmt.size ? Number(fmt.size) : fs.statSync(filePath).size;
  const bitrateKbps = fmt.bit_rate ? Math.round(Number(fmt.bit_rate) / 1000) : null;

  const width = vStream?.width || null;
  const height = vStream?.height || null;
  const { aspectRatio, orientation } = classifyAspect(width, height);
  const fps = parseFps(vStream?.r_frame_rate || vStream?.avg_frame_rate);

  const colorTransfer = vStream?.color_transfer || null;
  const colorPrimaries = vStream?.color_primaries || null;
  const pixFmt = vStream?.pix_fmt || null;
  const videoCodec = vStream?.codec_name || null;
  const isHdrOrLog = Boolean(
    (colorTransfer && /(arib-std-b67|smpte2084|log)/i.test(colorTransfer)) ||
      (colorPrimaries && /bt2020/i.test(colorPrimaries)) ||
      (pixFmt && /10le|12le/i.test(pixFmt)) ||
      (videoCodec === "prores" && /422|4444/i.test(pixFmt || ""))
  );

  let silenceSec = 0;
  let silenceSegments = 0;
  let silenceRatio = 0;
  let meanVolumeDb = null;
  let maxVolumeDb = null;
  let audioScanTruncated = false;

  if (primaryAudio && !opts.skipAudioScan && durationSec > 0) {
    const scanArgs = [];
    if (durationSec > 600) {
      scanArgs.push("-t", "600");
      audioScanTruncated = true;
    }
    scanArgs.push(
      "-i",
      filePath,
      "-vn",
      "-af",
      `silencedetect=noise=${silenceDb}dB:d=${silenceMin},volumedetect`,
      "-f",
      "null",
      "-"
    );
    let stderr = "";
    try {
      const res = execFileSync("ffmpeg", scanArgs, {
        encoding: "utf8",
        stdio: ["ignore", "pipe", "pipe"],
      });
      stderr = res || "";
    } catch (err) {
      stderr = (err.stderr ? err.stderr.toString("utf8") : "") || "";
    }

    // Note: ffmpeg writes filter stats to stderr even on exit 0; Node execFileSync discards stderr on exit 0 unless redirected
    if (!stderr) {
      try {
        stderr = execFileSync(
          "sh",
          [
            "-c",
            `ffmpeg ${scanArgs.map((x) => `'${String(x).replace(/'/g, "'\\''")}'`).join(" ")} 2>&1 >/dev/null || true`,
          ],
          { encoding: "utf8" }
        );
      } catch {
        stderr = "";
      }
    }

    const durMatches = [...stderr.matchAll(/silence_duration:\s*([0-9.]+)/g)];
    for (const m of durMatches) {
      silenceSec += Number(m[1]);
      silenceSegments += 1;
    }
    silenceSec = Math.round(silenceSec * 100) / 100;
    const scannedDur = Math.min(durationSec, 600);
    silenceRatio = scannedDur > 0 ? Math.round((silenceSec / scannedDur) * 1000) / 1000 : 0;

    const meanMatch = stderr.match(/mean_volume:\s*(-?[0-9.]+)\s*dB/);
    const maxMatch = stderr.match(/max_volume:\s*(-?[0-9.]+)\s*dB/);
    if (meanMatch) meanVolumeDb = Number(meanMatch[1]);
    if (maxMatch) maxVolumeDb = Number(maxMatch[1]);
  }

  const needsLoudnorm =
    meanVolumeDb !== null ? meanVolumeDb < -20 || (maxVolumeDb !== null && maxVolumeDb > -0.5) : false;

  return {
    path: filePath,
    fileName: path.basename(filePath),
    hasVideo: Boolean(vStream),
    audioStreams: aStreams.length,
    durationSec,
    sizeBytes,
    bitrateKbps,
    width,
    height,
    aspectRatio,
    orientation,
    fps,
    videoCodec,
    pixFmt,
    colorTransfer,
    colorPrimaries,
    isHdrOrLog,
    audioCodec: primaryAudio?.codec_name || null,
    sampleRate: primaryAudio?.sample_rate ? Number(primaryAudio.sample_rate) : null,
    channels: primaryAudio?.channels || null,
    silenceSec,
    silenceSegments,
    silenceRatio,
    meanVolumeDb,
    maxVolumeDb,
    needsLoudnorm,
    audioScanTruncated,
  };
}

function classifySource(summary, files) {
  const namesLower = files.map((f) => path.basename(f).toLowerCase()).join(" ");
  const hasScreenHint = /(screen|recording|demo|loom|cleanshot|walkthrough|quay man hinh)/.test(namesLower);
  const hasPodcastHint = /(podcast|interview|mic|cam1|cam2|talkshow)/.test(namesLower);

  if (summary.clipCount >= 4) {
    return {
      detectedArchetype: "event-broll-montage",
      suggestedPreset: "event-recap-montage",
      reason: `Folder contains ${summary.clipCount} clips (${summary.totalDurationSec}s total) — ideal for scene-split & montage assembly.`,
    };
  }
  if (
    summary.orientation === "landscape" &&
    (hasScreenHint || (summary.fps && summary.fps >= 55 && !summary.isHdrOrLog) || (summary.width && summary.width > 1920 && !summary.audioStreams))
  ) {
    return {
      detectedArchetype: "screen-recording-polish",
      suggestedPreset: "screen-demo-studio",
      reason: "Landscape desktop/high-fps capture or screen-recording naming detected.",
    };
  }
  if (summary.totalDurationSec >= 900 && (hasPodcastHint || summary.audioStreams >= 2)) {
    return {
      detectedArchetype: "podcast-multicam-edit",
      suggestedPreset: "podcast-multicam",
      reason: `Long-form recording (${Math.round(summary.totalDurationSec / 60)} min) suitable for multicam/diarized master + shorts split.`,
    };
  }
  if (summary.totalDurationSec >= 900 && summary.audioStreams >= 1) {
    return {
      detectedArchetype: "longform-to-shorts-repurpose",
      suggestedPreset: "viral-shorts-hormozi",
      reason: `Long-form dialogue source (${Math.round(summary.totalDurationSec / 60)} min) ready for highlight clipping + vertical captions.`,
    };
  }
  if (summary.orientation === "portrait" && summary.totalDurationSec > 0 && summary.totalDurationSec <= 180) {
    return {
      detectedArchetype: "viral-shorts-captions",
      suggestedPreset: "viral-shorts-hormozi",
      reason: `Vertical 9:16/4:5 short (${summary.totalDurationSec}s) matched to TikTok/Reels punchy pacing + active captions.`,
    };
  }
  if (summary.silenceRatio >= 0.18 && summary.audioStreams >= 1) {
    return {
      detectedArchetype: "talking-head-jumpcut-polish",
      suggestedPreset: "talking-head-crisp",
      reason: `High silence ratio (${Math.round(summary.silenceRatio * 100)}%) detected — auto-editor jumpcut cleanup recommended first.`,
    };
  }
  if (!summary.hasVideo && summary.audioStreams >= 1) {
    return {
      detectedArchetype: "audio-mastering-denoise",
      suggestedPreset: "podcast-multicam",
      reason: "Audio-only source — route to denoise, stem/EQ & EBU R128 loudness mastering.",
    };
  }
  return {
    detectedArchetype: "talking-head-jumpcut-polish",
    suggestedPreset: "talking-head-crisp",
    reason: "Standard single-clip video — default to clean talking-head/general post-production pass.",
  };
}

export function probeSource(targetPath, opts = {}) {
  const absTarget = path.resolve(targetPath);
  if (!fs.existsSync(absTarget)) {
    throw new Error(`Source path not found: ${absTarget}`);
  }
  const st = fs.statSync(absTarget);
  const files = collectMediaFiles(absTarget);
  if (files.length === 0) {
    throw new Error(`No supported media files found under: ${absTarget}`);
  }

  const maxScan = 20;
  const scannedFiles = files.slice(0, maxScan);
  const clipProfiles = scannedFiles.map((f, idx) =>
    probeSingleFile(f, {
      ...opts,
      // For large folders, only deep-scan audio on the first 3 clips to stay fast
      skipAudioScan: opts.skipAudioScan || (files.length > 3 && idx >= 3),
    })
  );

  const primary = clipProfiles.find((c) => c.hasVideo) || clipProfiles[0];
  const totalDurationSec =
    Math.round(clipProfiles.reduce((s, c) => s + (c.durationSec || 0), 0) * 100) / 100;
  const totalSizeBytes = clipProfiles.reduce((s, c) => s + (c.sizeBytes || 0), 0);
  const audioScanned = clipProfiles.filter((c) => c.meanVolumeDb !== null || c.silenceSegments > 0 || c.audioStreams > 0);

  const summary = {
    sourcePath: absTarget,
    isDirectory: st.isDirectory(),
    clipCount: files.length,
    inspectedClips: clipProfiles.length,
    videoClips: files.filter((f) => VIDEO_EXTS.has(path.extname(f).toLowerCase())).length,
    totalDurationSec,
    totalSizeBytes,
    hasVideo: Boolean(primary.hasVideo),
    width: primary.width,
    height: primary.height,
    aspectRatio: primary.aspectRatio,
    orientation: primary.orientation,
    fps: primary.fps,
    videoCodec: primary.videoCodec,
    isHdrOrLog: clipProfiles.some((c) => c.isHdrOrLog),
    audioStreams: primary.audioStreams,
    silenceRatio: primary.silenceRatio,
    silenceSec: primary.silenceSec,
    meanVolumeDb: primary.meanVolumeDb,
    maxVolumeDb: primary.maxVolumeDb,
    needsLoudnorm: clipProfiles.some((c) => c.needsLoudnorm),
    audioScannedCount: audioScanned.length,
  };

  const classification = classifySource(summary, files);

  return {
    ...summary,
    ...classification,
    clips: clipProfiles,
  };
}

function printHuman(report) {
  console.log("=== super-edit Source Profile ===");
  console.log(`Source:      ${report.sourcePath}`);
  console.log(`Type:        ${report.isDirectory ? `Directory (${report.clipCount} media file(s))` : "Single file"}`);
  if (report.hasVideo) {
    console.log(
      `Video:       ${report.width}x${report.height} (${report.aspectRatio}, ${report.orientation}) @ ${report.fps || "?"}fps · ${report.videoCodec} · HDR/Log=${report.isHdrOrLog}`
    );
  } else {
    console.log("Video:       None (audio-only)");
  }
  console.log(`Duration:    ${report.totalDurationSec}s (${Math.round((report.totalSizeBytes / 1048576) * 10) / 10} MB)`);
  console.log(
    `Audio:       streams=${report.audioStreams} · silence=${Math.round(report.silenceRatio * 100)}% (${report.silenceSec}s) · mean=${report.meanVolumeDb ?? "n/a"} dB · max=${report.maxVolumeDb ?? "n/a"} dB · needsLoudnorm=${report.needsLoudnorm}`
  );
  console.log("");
  console.log(`Detected Archetype: ${report.detectedArchetype}`);
  console.log(`Suggested Preset:   ${report.suggestedPreset}`);
  console.log(`Reason:             ${report.reason}`);
}

function runSelfTest() {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "super-edit-probe-test-"));
  const clipPath = path.join(tmpDir, "talking_sample.mp4");
  try {
    // Synthesize 4.0s clip: 1.5s 440Hz tone + 1.5s pure silence + 1.0s 440Hz tone
    execFileSync(
      "ffmpeg",
      [
        "-y",
        "-f",
        "lavfi",
        "-i",
        "color=c=#18181b:s=1280x720:r=30:d=4",
        "-f",
        "lavfi",
        "-i",
        "sine=frequency=440:sample_rate=44100:duration=1.5",
        "-f",
        "lavfi",
        "-i",
        "anullsrc=channel_layout=mono:sample_rate=44100:d=1.5",
        "-f",
        "lavfi",
        "-i",
        "sine=frequency=520:sample_rate=44100:duration=1.0",
        "-filter_complex",
        "[1:a][2:a][3:a]concat=n=3:v=0:a=1[aout]",
        "-map",
        "0:v",
        "-map",
        "[aout]",
        "-c:v",
        "libx264",
        "-preset",
        "ultrafast",
        "-pix_fmt",
        "yuv420p",
        "-c:a",
        "aac",
        "-shortest",
        clipPath,
      ],
      { stdio: ["ignore", "pipe", "pipe"] }
    );

    const report = probeSource(clipPath);
    const errors = [];
    if (report.width !== 1280 || report.height !== 720) {
      errors.push(`Expected 1280x720, got ${report.width}x${report.height}`);
    }
    if (report.orientation !== "landscape" || report.aspectRatio !== "16:9") {
      errors.push(`Expected landscape 16:9, got ${report.orientation} ${report.aspectRatio}`);
    }
    if (report.durationSec < 3.5) {
      errors.push(`Expected durationSec >= 3.5, got ${report.durationSec}`);
    }
    if (report.silenceRatio < 0.2) {
      errors.push(`Expected silenceRatio >= 0.2, got ${report.silenceRatio}`);
    }
    if (report.meanVolumeDb === null) {
      errors.push("Expected non-null meanVolumeDb from volumedetect");
    }
    if (report.detectedArchetype !== "talking-head-jumpcut-polish") {
      errors.push(`Expected archetype talking-head-jumpcut-polish, got ${report.detectedArchetype}`);
    }
    if (errors.length > 0) {
      console.error("probe-source self-test failed:");
      for (const e of errors) console.error(`  - ${e}`);
      process.exit(1);
    }
    console.log(
      `probe-source self-test passed: ${report.width}x${report.height} ${report.aspectRatio}, dur=${report.totalDurationSec}s, silence=${Math.round(report.silenceRatio * 100)}%, mean=${report.meanVolumeDb} dB -> ${report.detectedArchetype}.`
    );
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
}

const isEntry = process.argv[1] && path.resolve(process.argv[1]) === path.resolve(new URL(import.meta.url).pathname);
if (isEntry) {
  const opts = parseArgs(process.argv.slice(2));
  if (opts.help || (!opts.selfTest && !opts.target)) {
    console.log(
      "Usage: super-edit-probe <file-or-dir> [--json] [--silence-db -35] [--silence-min 0.4] [--skip-audio-scan] [--self-test]"
    );
    process.exit(opts.help ? 0 : 1);
  }
  if (opts.selfTest) {
    runSelfTest();
  } else {
    const res = probeSource(opts.target, opts);
    if (opts.json) console.log(JSON.stringify(res, null, 2));
    else printHuman(res);
  }
}
