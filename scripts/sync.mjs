#!/usr/bin/env node
import { execFileSync } from "node:child_process";
import crypto from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const SOURCES_PATH = path.join(ROOT, "sources.json");

const MAX_FILE_BYTES = 2 * 1024 * 1024;
const MEDIA_EXTS = new Set([
  ".mp4",
  ".mov",
  ".mkv",
  ".avi",
  ".webm",
  ".m4v",
  ".mp3",
  ".wav",
  ".m4a",
  ".ogg",
  ".flac",
  ".aac",
  ".gif",
  ".png",
  ".jpg",
  ".jpeg",
  ".webp",
  ".bmp",
  ".tif",
  ".tiff",
  ".ico",
  ".zip",
  ".gz",
  ".psd",
  ".aep",
  ".pdf",
  ".woff",
  ".woff2",
  ".ttf",
  ".otf",
]);

function run(cmd, args, cwd = ROOT) {
  return execFileSync(cmd, args, {
    cwd,
    encoding: "utf8",
    stdio: ["ignore", "pipe", "pipe"],
  }).trim();
}

function getRealHome() {
  if (process.env.REAL_HOME) return process.env.REAL_HOME;
  try {
    return os.userInfo().homedir;
  } catch {
    return os.homedir();
  }
}

function resolveLocalPath(rawPath) {
  if (!rawPath.startsWith("~/") && rawPath !== "~") return rawPath;
  const rel = rawPath === "~" ? "" : rawPath.slice(2);
  const candidates = [
    path.join(getRealHome(), rel),
    path.join(process.env.HOME || getRealHome(), rel),
  ];
  for (const c of candidates) {
    if (fs.existsSync(c)) return c;
  }
  return candidates[0];
}

function shouldSkipName(name) {
  return (
    name === ".git" ||
    name === "node_modules" ||
    name === "__pycache__" ||
    name === ".DS_Store" ||
    name.endsWith(".pyc")
  );
}

function isFilteredFile(filePath, sizeBytes, opts) {
  if (opts.allowMedia) return false;
  if (sizeBytes > MAX_FILE_BYTES) return true;
  const lower = filePath.toLowerCase();
  if (lower.endsWith(".tar.gz")) return true;
  const ext = path.extname(lower);
  if (MEDIA_EXTS.has(ext)) return true;
  return false;
}

function isExcludedRel(relPosix, excludeDirs) {
  if (!Array.isArray(excludeDirs) || excludeDirs.length === 0) return false;
  return excludeDirs.some((ex) => {
    const clean = ex.replace(/^\/+|\/+$/g, "");
    return relPosix === clean || relPosix.startsWith(`${clean}/`);
  });
}

function copyFiltered(src, dest, opts = {}, relPrefix = "") {
  const stat = fs.lstatSync(src);
  if (stat.isSymbolicLink()) return;
  if (stat.isDirectory()) {
    const relPosix = relPrefix.replace(/\\/g, "/");
    if (relPosix && isExcludedRel(relPosix, opts.excludeDirs)) return;
    fs.mkdirSync(dest, { recursive: true });
    for (const entry of fs.readdirSync(src)) {
      if (shouldSkipName(entry)) continue;
      const nextRel = relPrefix ? `${relPrefix}/${entry}` : entry;
      copyFiltered(path.join(src, entry), path.join(dest, entry), opts, nextRel);
    }
  } else if (stat.isFile()) {
    if (isFilteredFile(src, stat.size, opts)) return;
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    fs.copyFileSync(src, dest);
    const mode = stat.mode & 0o777;
    if (mode & 0o111) fs.chmodSync(dest, mode);
  }
}

function dirDigest(dir) {
  if (!fs.existsSync(dir)) return "";
  const hash = crypto.createHash("sha256");
  const walk = (cur, rel = "") => {
    for (const entry of fs.readdirSync(cur, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
      if (shouldSkipName(entry.name)) continue;
      const full = path.join(cur, entry.name);
      const nextRel = rel ? `${rel}/${entry.name}` : entry.name;
      if (entry.isDirectory()) walk(full, nextRel);
      else if (entry.isFile()) {
        hash.update(nextRel).update("\0").update(fs.readFileSync(full)).update("\0");
      }
    }
  };
  walk(dir);
  return hash.digest("hex");
}

function countFiles(dir) {
  if (!fs.existsSync(dir)) return 0;
  let count = 0;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (shouldSkipName(entry.name)) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) count += countFiles(full);
    else if (entry.isFile()) count += 1;
  }
  return count;
}

function parseFrontmatter(mdText) {
  const match = mdText.match(/^---\r?\n([\s\S]*?)\r?\n---/);
  if (!match) return {};
  const data = {};
  const lines = match[1].split(/\r?\n/);
  let activeKey = null;
  let blockLines = [];

  const flushBlock = () => {
    if (activeKey) {
      data[activeKey] = blockLines.join(" ").trim();
      activeKey = null;
      blockLines = [];
    }
  };

  for (const line of lines) {
    if (activeKey && (/^\s+/.test(line) || line.trim() === "")) {
      if (line.trim() !== "") blockLines.push(line.trim());
      continue;
    }
    flushBlock();
    const kv = line.match(/^([A-Za-z0-9_-]+):\s*(.*)$/);
    if (!kv) continue;
    const key = kv[1];
    const val = kv[2].trim();
    if (/^[>|][+-]?$/.test(val)) {
      activeKey = key;
      blockLines = [];
    } else {
      data[key] = val.replace(/^['"]|['"]$/g, "").trim();
    }
  }
  flushBlock();
  return data;
}

function findSkillFiles(dir, relBase = "") {
  const found = [];
  if (!fs.existsSync(dir)) return found;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (shouldSkipName(entry.name)) continue;
    const full = path.join(dir, entry.name);
    const rel = relBase ? `${relBase}/${entry.name}` : entry.name;
    if (entry.isDirectory()) {
      found.push(...findSkillFiles(full, rel));
    } else if (entry.isFile() && entry.name.toLowerCase() === "skill.md") {
      found.push({ full, rel: rel.replace(/\\/g, "/") });
    }
  }
  return found.sort((a, b) => a.rel.localeCompare(b.rel));
}

function generateSkillIndex(name, spec, destDir) {
  const skills = findSkillFiles(destDir);
  const groups = new Map();

  for (const item of skills) {
    const dirRel = path.posix.dirname(item.rel);
    const topGroup = dirRel === "." ? "root" : dirRel.split("/")[0];
    if (!groups.has(topGroup)) groups.set(topGroup, []);
    const text = fs.readFileSync(item.full, "utf8");
    const fm = parseFrontmatter(text);
    const skillName = fm.name || (dirRel === "." ? name : path.posix.basename(dirRel));
    const desc = (fm.description || "Read entry SKILL.md for instructions.")
      .replace(/\|/g, "\\|")
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, 220);
    groups.get(topGroup).push({
      skillName,
      rel: item.rel,
      desc,
    });
  }

  const lines = [
    `# ${name} — Skill Index`,
    "",
    `Upstream: ${spec.repo}`,
    "",
    "Read **only** the specific `SKILL.md` needed for the current task.",
    "",
  ];

  const sortedGroups = [...groups.keys()].sort((a, b) => a.localeCompare(b));
  for (const grp of sortedGroups) {
    if (sortedGroups.length > 1) {
      lines.push(`## ${grp}`, "");
    }
    lines.push("| Skill | Entry | Purpose |", "|---|---|---|");
    for (const row of groups.get(grp)) {
      lines.push(`| \`${row.skillName}\` | [${row.rel}](${row.rel}) | ${row.desc} |`);
    }
    lines.push("");
  }

  fs.writeFileSync(path.join(destDir, "INDEX.md"), lines.join("\n"), "utf8");
}

function cloneGitEngine(name, spec, srcTmp) {
  const branch = spec.branch || "main";
  const hasSparse = Array.isArray(spec.sparsePaths) && spec.sparsePaths.length > 0;

  if (hasSparse) {
    run("git", [
      "clone",
      "--depth",
      "1",
      "--filter=blob:none",
      "--no-checkout",
      "--branch",
      branch,
      spec.repo,
      srcTmp,
    ]);
    run("git", ["sparse-checkout", "init", "--cone"], srcTmp);
    run("git", ["sparse-checkout", "set", ...spec.sparsePaths], srcTmp);
    run("git", ["checkout"], srcTmp);
  } else {
    run("git", ["clone", "--depth", "1", "--branch", branch, spec.repo, srcTmp]);
  }

  return {
    branch,
    sha: run("git", ["rev-parse", "HEAD"], srcTmp),
    commitDate: run("git", ["show", "-s", "--format=%cI", "HEAD"], srcTmp),
  };
}

function syncEngine(name, spec, enginesRoot, tmpRoot, existingLockEntry, opts) {
  const destDir = path.join(enginesRoot, name);
  const srcTmp = path.join(tmpRoot, `src-${name}`);
  fs.mkdirSync(srcTmp, { recursive: true });

  const lockEntry = {
    type: spec.type,
    repo: spec.repo,
    license: spec.license,
    entrySkill: spec.entrySkill,
  };

  if (spec.type === "local") {
    const resolved = resolveLocalPath(spec.localPath);
    const hasExisting = fs.existsSync(path.join(destDir, spec.entrySkill));
    if (opts.ciMode || !fs.existsSync(resolved)) {
      if (hasExisting && existingLockEntry) {
        console.log(
          `  [SKIP] local engine "${name}" (${opts.ciMode ? "--ci mode" : "source missing"}); preserving vendored snapshot`
        );
        return existingLockEntry;
      }
      throw new Error(`Local source missing for "${name}": ${resolved}`);
    }

    const stageDir = path.join(tmpRoot, `stage-${name}`);
    fs.mkdirSync(stageDir, { recursive: true });
    for (const rule of spec.copies) {
      const srcPath = rule.from === "." ? resolved : path.join(resolved, rule.from);
      const destPath = rule.to === "." ? stageDir : path.join(stageDir, rule.to);
      copyFiltered(srcPath, destPath, {
        excludeDirs: spec.excludeDirs,
        allowMedia: spec.allowMedia,
      });
    }
    const prevDigest = hasExisting ? dirDigest(destDir) : "";
    const nextDigest = dirDigest(stageDir);
    if (prevDigest && prevDigest === nextDigest && existingLockEntry?.version) {
      lockEntry.version = existingLockEntry.version;
      lockEntry.fileCount = countFiles(destDir);
      return lockEntry;
    }
    fs.rmSync(destDir, { recursive: true, force: true });
    fs.mkdirSync(destDir, { recursive: true });
    copyFiltered(stageDir, destDir, { allowMedia: true });
    lockEntry.version = `local-${new Date().toISOString().slice(0, 10)}`;
    lockEntry.fileCount = countFiles(destDir);
    return lockEntry;
  }

  if (spec.type === "git") {
    const meta = cloneGitEngine(name, spec, srcTmp);
    lockEntry.branch = meta.branch;
    lockEntry.sha = meta.sha;
    lockEntry.commitDate = meta.commitDate;

    fs.rmSync(destDir, { recursive: true, force: true });
    fs.mkdirSync(destDir, { recursive: true });

    for (const rule of spec.copies) {
      const srcPath = rule.from === "." ? srcTmp : path.join(srcTmp, rule.from);
      if (!fs.existsSync(srcPath)) {
        throw new Error(`Missing upstream path "${rule.from}" in ${name}`);
      }
      const destPath = rule.to === "." ? destDir : path.join(destDir, rule.to);
      copyFiltered(srcPath, destPath, {
        excludeDirs: spec.excludeDirs,
        allowMedia: spec.allowMedia,
      });
    }

    if (spec.generateIndex) {
      generateSkillIndex(name, spec, destDir);
    }

    const entryFile = path.join(destDir, spec.entrySkill);
    if (!fs.existsSync(entryFile)) {
      throw new Error(`Entry skill missing after sync for ${name}: ${entryFile}`);
    }

    lockEntry.fileCount = countFiles(destDir);
    return lockEntry;
  }

  throw new Error(`Unsupported engine type "${spec.type}" for ${name}`);
}

function syncTrackedRuntimes(trackedSpec = {}) {
  const locked = {};
  for (const name of Object.keys(trackedSpec).sort()) {
    const info = trackedSpec[name];
    const branch = info.branch || "main";
    let sha = "";
    try {
      let out = run("git", ["ls-remote", info.repo, `refs/heads/${branch}`]);
      sha = out.split(/\s+/)[0] || "";
      if (!sha) {
        out = run("git", ["ls-remote", info.repo, "HEAD"]);
        sha = out.split(/\s+/)[0] || "";
      }
    } catch {
      sha = "";
    }
    locked[name] = {
      repo: info.repo,
      branch,
      role: info.role,
      sha,
    };
  }
  return locked;
}

function writeUpstreamWatch(manifest, lockPayload) {
  const watchPath = path.join(ROOT, manifest.watchFile || "UPSTREAM-WATCH.md");
  const lines = [
    "# Upstream Watch",
    "",
    `Auto-generated by \`scripts/sync.mjs\`. Locked snapshot timestamp: \`${lockPayload.updatedAt}\`.`,
    "",
    "## Vendored Video Editing Skill Engines",
    "",
    "| Engine | Source | Ref / Version | Files |",
    "|---|---|---|---|",
  ];

  for (const [name, info] of Object.entries(lockPayload.engines || {})) {
    const rev = info.sha ? `\`${info.sha.slice(0, 12)}\`` : `\`${info.version || "local"}\``;
    const url = info.repo.startsWith("http") ? info.repo.replace(/\.git$/, "") : info.repo;
    lines.push(`| \`${name}\` | ${url} | ${rev} | ${info.fileCount} |`);
  }

  lines.push(
    "",
    "## Tracked Post-Production Runtime Repositories (SHA Watch)",
    "",
    "| Runtime | Repo | Branch | Latest SHA | Role |",
    "|---|---|---|---|---|"
  );

  for (const [name, info] of Object.entries(lockPayload.trackedRuntimes || {})) {
    const url = info.repo.replace(/\.git$/, "");
    const shaShort = info.sha ? `\`${info.sha.slice(0, 12)}\`` : "`unresolved`";
    lines.push(`| \`${name}\` | ${url} | \`${info.branch}\` | ${shaShort} | ${info.role} |`);
  }
  lines.push("");

  fs.writeFileSync(watchPath, lines.join("\n"), "utf8");
}

function validateRepo(manifest) {
  const errors = [];
  const skillRoot = path.join(ROOT, "skills/super-edit");
  const coreSkill = path.join(skillRoot, "SKILL.md");

  if (!fs.existsSync(coreSkill)) {
    errors.push("Missing core skills/super-edit/SKILL.md");
  } else {
    const stat = fs.statSync(coreSkill);
    if (stat.size > 8192) {
      errors.push(`Core SKILL.md exceeds 8192 bytes (${stat.size} bytes)`);
    }
    const fm = parseFrontmatter(fs.readFileSync(coreSkill, "utf8"));
    if (fm.name !== "super-edit") {
      errors.push(`Core SKILL.md frontmatter name must be "super-edit", got "${fm.name || ""}"`);
    }
    if (!fm.description || fm.description.length < 40) {
      errors.push("Core SKILL.md frontmatter description missing or too short");
    }
  }

  const prefsPath = path.join(skillRoot, "overrides/preferences.md");
  if (!fs.existsSync(prefsPath)) {
    errors.push("Missing skills/super-edit/overrides/preferences.md");
  }

  const companions = [
    "recommender/SKILL.md",
    "recommender/catalog.json",
    "source-profiler/SKILL.md",
    "edit-presets/INDEX.md",
    "caption-sub-dub/SKILL.md",
    "audio-color-mastering/SKILL.md",
    "capcut-nle-interchange/SKILL.md",
    "screen-polish-templates/SKILL.md",
  ];
  for (const rel of companions) {
    const p = path.join(skillRoot, "companions", rel);
    if (!fs.existsSync(p)) errors.push(`Missing companion file: companions/${rel}`);
  }

  const editPresets = [
    "talking-head-crisp.md",
    "viral-shorts-hormozi.md",
    "podcast-multicam.md",
    "screen-demo-studio.md",
    "event-recap-montage.md",
    "ecommerce-ugc-cut.md",
    "clean-doc-explainer.md",
  ];
  for (const s of editPresets) {
    const p = path.join(skillRoot, "companions/edit-presets", s);
    if (!fs.existsSync(p)) errors.push(`Missing edit preset: companions/edit-presets/${s}`);
  }

  const catalogPath = path.join(skillRoot, "companions/recommender/catalog.json");
  if (!fs.existsSync(catalogPath)) {
    errors.push("Missing companions/recommender/catalog.json");
  } else {
    try {
      const cat = JSON.parse(fs.readFileSync(catalogPath, "utf8"));
      if (!cat.presets || typeof cat.presets !== "object") {
        errors.push("catalog.json missing presets map");
      } else {
        for (const [id, pInfo] of Object.entries(cat.presets)) {
          if (!pInfo.file || !fs.existsSync(path.join(skillRoot, pInfo.file))) {
            errors.push(`catalog.json preset "${id}" points to missing file: ${pInfo.file}`);
          }
        }
      }
      if (!Array.isArray(cat.archetypes) || cat.archetypes.length === 0) {
        errors.push("catalog.json missing archetypes array");
      } else {
        for (const arch of cat.archetypes) {
          if (!cat.presets?.[arch.primaryPreset]) {
            errors.push(`Archetype "${arch.id}" references unknown primaryPreset "${arch.primaryPreset}"`);
          }
          for (const ref of arch.templateRefs || []) {
            if (!fs.existsSync(path.join(skillRoot, ref))) {
              errors.push(`Archetype "${arch.id}" missing templateRef on disk: ${ref}`);
            }
          }
          for (const skillRef of arch.engineRefs || []) {
            if (!fs.existsSync(path.join(skillRoot, skillRef))) {
              errors.push(`Archetype "${arch.id}" missing engineRef on disk: ${skillRef}`);
            }
          }
        }
      }
    } catch (err) {
      errors.push(`Invalid JSON in catalog.json: ${err.message}`);
    }
  }

  const lockPath = path.join(ROOT, manifest.lockFile);
  if (!fs.existsSync(lockPath)) {
    errors.push(`Missing lock file: ${manifest.lockFile}`);
  } else {
    const lock = JSON.parse(fs.readFileSync(lockPath, "utf8"));
    const enginesRoot = path.join(ROOT, manifest.enginesDir);
    for (const [name, spec] of Object.entries(manifest.engines)) {
      if (!lock.engines || !lock.engines[name]) {
        errors.push(`Engine "${name}" missing from ${manifest.lockFile}`);
        continue;
      }
      const entry = path.join(enginesRoot, name, spec.entrySkill);
      if (!fs.existsSync(entry)) {
        errors.push(`Missing entrySkill for "${name}": ${path.relative(ROOT, entry)}`);
      }
    }
  }

  for (const sh of ["install.sh", "update.sh", "doctor.sh"]) {
    const p = path.join(ROOT, "scripts", sh);
    if (!fs.existsSync(p)) {
      errors.push(`Missing script: scripts/${sh}`);
    } else {
      try {
        run("bash", ["-n", p]);
      } catch (err) {
        errors.push(`Bash syntax check failed for scripts/${sh}: ${err.message}`);
      }
    }
  }

  for (const js of ["sync.mjs", "probe-source.mjs", "recommend.mjs"]) {
    const p = path.join(ROOT, "scripts", js);
    if (!fs.existsSync(p)) {
      errors.push(`Missing script: scripts/${js}`);
    } else {
      try {
        run(process.execPath, ["--check", p]);
      } catch (err) {
        errors.push(`Node syntax check failed for scripts/${js}: ${err.message}`);
      }
    }
  }

  if (errors.length > 0) {
    console.error("Validation failed:");
    for (const e of errors) console.error(`  - ${e}`);
    process.exit(1);
  }
  const count = Object.keys(manifest.engines).length;
  console.log(
    `Validation passed: core SKILL.md, overrides, 7 companions, 7 edit presets, recommender catalog, lockfile, and all ${count} engines verified.`
  );
}

function main() {
  const args = process.argv.slice(2);
  const manifest = JSON.parse(fs.readFileSync(SOURCES_PATH, "utf8"));

  if (args.includes("--validate")) {
    validateRepo(manifest);
    return;
  }

  const ciMode = args.includes("--ci");
  let onlyEngine = null;
  const engIdx = args.indexOf("--engine");
  if (engIdx !== -1) {
    onlyEngine = args[engIdx + 1];
    if (!onlyEngine || !manifest.engines[onlyEngine]) {
      console.error("Unknown or missing engine name after --engine");
      process.exit(1);
    }
  }

  const enginesRoot = path.join(ROOT, manifest.enginesDir);
  const lockPath = path.join(ROOT, manifest.lockFile);
  let existingLock = { schemaVersion: 1, engines: {}, trackedRuntimes: {} };
  if (fs.existsSync(lockPath)) {
    try {
      existingLock = JSON.parse(fs.readFileSync(lockPath, "utf8"));
    } catch {
      existingLock = { schemaVersion: 1, engines: {}, trackedRuntimes: {} };
    }
  }

  const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), "super-edit-sync-"));
  try {
    const nextEngines = { ...(existingLock.engines || {}) };
    const names = onlyEngine ? [onlyEngine] : Object.keys(manifest.engines).sort();
    for (const name of names) {
      console.log(`Syncing ${name}...`);
      const result = syncEngine(
        name,
        manifest.engines[name],
        enginesRoot,
        tmpRoot,
        existingLock.engines ? existingLock.engines[name] : null,
        { ciMode }
      );
      nextEngines[name] = result;
      const rev = result.sha ? result.sha.slice(0, 12) : result.version;
      console.log(`  ok (${rev}, ${result.fileCount} files)`);
    }

    const sortedEngines = {};
    for (const k of Object.keys(nextEngines).sort()) {
      sortedEngines[k] = nextEngines[k];
    }

    const trackedRuntimes = onlyEngine
      ? existingLock.trackedRuntimes || {}
      : syncTrackedRuntimes(manifest.trackedRuntimes);

    const unchanged =
      !onlyEngine &&
      Boolean(existingLock.updatedAt) &&
      fs.existsSync(path.join(ROOT, manifest.watchFile || "UPSTREAM-WATCH.md")) &&
      JSON.stringify({ engines: sortedEngines, trackedRuntimes }) ===
        JSON.stringify({ engines: existingLock.engines || {}, trackedRuntimes: existingLock.trackedRuntimes || {} });
    if (unchanged) {
      console.log(`All engines & tracked runtimes unchanged; keeping existing ${path.relative(ROOT, lockPath)} and ${manifest.watchFile || "UPSTREAM-WATCH.md"}.`);
      return;
    }

    const lockPayload = {
      schemaVersion: 1,
      updatedAt: new Date().toISOString(),
      engines: sortedEngines,
      trackedRuntimes,
    };

    fs.writeFileSync(lockPath, JSON.stringify(lockPayload, null, 2) + "\n", "utf8");
    writeUpstreamWatch(manifest, lockPayload);
    console.log(`Wrote ${path.relative(ROOT, lockPath)} and ${manifest.watchFile || "UPSTREAM-WATCH.md"}`);
  } finally {
    fs.rmSync(tmpRoot, { recursive: true, force: true });
  }
}

main();
