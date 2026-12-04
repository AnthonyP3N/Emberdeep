#!/usr/bin/env node
// Static gate for the studio's deliverables. No dependencies, Node 18+.
//
//   node scripts/check-game.mjs            # checks levels + game (whatever exists)
//   node scripts/check-game.mjs --levels   # only output/levels.json (Level Designer)
//   node scripts/check-game.mjs --dir baseline/run   # check the solo baseline (same file layout)
//
// Exit code 0 = every check passed. Prints one line per check and a final
// "CHECK PASS" or "CHECK FAIL" line. Agents paste that final block into their
// completion report.
//
// Why these checks exist: an earlier build shipped with its non-ASCII glyphs
// corrupted by a bad save, so source files must now be pure ASCII
// (write symbols as \u escapes in JS strings instead).

import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const onlyLevels = process.argv.includes("--levels");
const dirArg = process.argv.indexOf("--dir");
const outRoot = path.resolve(root, dirArg > -1 && process.argv[dirArg + 1] ? process.argv[dirArg + 1] : "output");
const results = [];
const ok = (name, detail = "") => results.push({ pass: true, name, detail });
const bad = (name, detail = "") => results.push({ pass: false, name, detail });
const rel = (p) => path.relative(root, p).split(path.sep).join("/");
const read = (p) => fs.readFileSync(p);

function checkAscii(file) {
  const buf = read(file);
  if (buf.length >= 3 && buf[0] === 0xef && buf[1] === 0xbb && buf[2] === 0xbf) {
    bad(`ascii ${rel(file)}`, "file starts with a UTF-8 BOM; save as plain ASCII without BOM");
    return;
  }
  if (buf.length >= 2 && ((buf[0] === 0xff && buf[1] === 0xfe) || (buf[0] === 0xfe && buf[1] === 0xff))) {
    bad(`ascii ${rel(file)}`, "file is UTF-16 (PowerShell default?); save as plain ASCII");
    return;
  }
  const hits = [];
  let line = 1, col = 1;
  for (let i = 0; i < buf.length; i++) {
    const b = buf[i];
    if (b === 0x0a) { line++; col = 1; continue; }
    if (b >= 0x80 || (b < 0x20 && b !== 0x09 && b !== 0x0d)) {
      if (hits.length < 8) hits.push(`line ${line} col ${col} byte 0x${b.toString(16)}`);
      else if (hits.length === 8) hits.push("...");
    }
    col++;
  }
  if (hits.length) bad(`ascii ${rel(file)}`, `non-ASCII or control bytes: ${hits.join("; ")}. Use \\uXXXX escapes in JS strings and HTML entities in markup.`);
  else ok(`ascii ${rel(file)}`);
}

function walk(dir) {
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((d) =>
    d.isDirectory() ? walk(path.join(dir, d.name)) : [path.join(dir, d.name)]);
}

// ---------- levels.json ----------
const levelsPath = path.join(outRoot, "levels.json");
const designPath = path.join(outRoot, "game-design.md");
let levels = null;
if (!fs.existsSync(levelsPath)) {
  bad("levels.json exists", `${rel(levelsPath)} not found`);
} else {
  checkAscii(levelsPath);
  try {
    levels = JSON.parse(read(levelsPath).toString("utf8"));
    ok("levels.json parses");
  } catch (e) {
    bad("levels.json parses", e.message);
  }
}
if (levels) {
  const floors = Array.isArray(levels.floors) ? levels.floors : [];
  floors.length === 5 ? ok("levels.json has 5 floors") : bad("levels.json has 5 floors", `found ${floors.length}`);
  const exits = floors.map((f) => f.exit).join(",");
  exits === "stairs,stairs,stairs,stairs,core" ? ok("exits are stairs x4 then core")
    : bad("exits are stairs x4 then core", `found ${exits}`);
  const g = levels.grid || {};
  (g.cols * g.tileSize <= 1000 && g.rows * g.tileSize <= 700)
    ? ok("grid fits 1000x700", `${g.cols}x${g.rows} @ ${g.tileSize}px`)
    : bad("grid fits 1000x700", `${g.cols}x${g.rows} @ ${g.tileSize}px`);
  const budgets = floors.map((f) => f.enemyBudget);
  budgets.every((b, i) => i === 0 || b >= budgets[i - 1])
    ? ok("enemyBudget never decreases (R8)", budgets.join(" "))
    : bad("enemyBudget never decreases (R8)", budgets.join(" "));
  if (fs.existsSync(designPath)) {
    const design = read(designPath).toString("utf8").toLowerCase();
    const names = new Set();
    for (const f of floors) {
      for (const e of f.enemyTable || []) names.add(e.type);
      for (const it of f.itemTable || []) names.add(it.type);
    }
    for (const gi of (levels.fairness && levels.fairness.guaranteedPerFloor) || []) names.add(gi.item);
    const missing = [...names].filter((n) => !design.includes(String(n).toLowerCase()));
    missing.length ? bad("every enemy/item name is in game-design.md", `missing: ${missing.join(", ")}`)
      : ok("every enemy/item name is in game-design.md", `${names.size} names`);
  } else {
    bad("game-design.md exists", `${rel(designPath)} not found`);
  }
}

// ---------- game ----------
if (!onlyLevels) {
  const gameDir = path.join(outRoot, "game");
  const indexPath = path.join(gameDir, "index.html");
  const levelsJsPath = path.join(gameDir, "levels.js");
  for (const f of walk(gameDir)) if (/\.(html|js|css|md|json)$/i.test(f)) checkAscii(f);

  if (!fs.existsSync(indexPath)) {
    bad("index.html exists", `${rel(indexPath)} not found`);
  } else {
    const html = read(indexPath).toString("utf8");
    /<meta\s+charset=["']?utf-8/i.test(html) ? ok("index.html declares <meta charset=\"utf-8\">")
      : bad("index.html declares <meta charset=\"utf-8\">");
    html.includes("\ufffd") ? bad("no U+FFFD replacement chars") : ok("no U+FFFD replacement chars");

    const scripts = [...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)];
    const inline = scripts.filter((m) => !/\bsrc\s*=/.test(m[1])).map((m) => m[2]);
    const srcs = scripts.map((m) => (m[1].match(/\bsrc\s*=\s*["']([^"']+)["']/) || [])[1]).filter(Boolean);
    inline.length ? ok("has inline game script", `${inline.length} block(s)`) : bad("has inline game script");
    const external = srcs.filter((s) => /^(https?:)?\/\//i.test(s));
    external.length ? bad("no external scripts", external.join(", ")) : ok("no external scripts");
    const js = inline.join("\n;\n");
    try { new vm.Script(js, { filename: "index.html<script>" }); ok("inline JS syntax"); }
    catch (e) { bad("inline JS syntax", `${e.message}`); }
    /Math\.random\s*\(/.test(js) ? bad("no Math.random (G1/G5: use the seeded RNG)") : ok("no Math.random (G1/G5)");
    /\b(fetch|XMLHttpRequest|WebSocket|importScripts)\b/.test(js) ? bad("no network calls")
      : ok("no network calls");
    /GAME_TEST/.test(js) ? ok("exposes window.GAME_TEST") : bad("exposes window.GAME_TEST", "see docs/test-hook.md");
    const lines = js.split("\n").length;
    lines <= 2400 ? ok("script size", `${lines} lines`) : bad("script size", `${lines} lines (> 2400); cut COULD/SHOULD scope`);
  }

  if (!fs.existsSync(levelsJsPath)) {
    bad("levels.js exists", `${rel(levelsJsPath)} not found`);
  } else {
    try {
      const sandbox = { window: {} };
      vm.runInNewContext(read(levelsJsPath).toString("utf8"), sandbox, { filename: "levels.js" });
      const L = sandbox.window.LEVELS;
      if (!L || typeof L !== "object") bad("levels.js sets window.LEVELS");
      else if (levels && JSON.stringify(L) !== JSON.stringify(levels)) bad("levels.js matches levels.json", "content differs; regenerate levels.js from levels.json");
      else ok("levels.js sets window.LEVELS and matches levels.json");
    } catch (e) {
      bad("levels.js runs", e.message);
    }
  }
}

let failed = 0;
for (const r of results) {
  if (!r.pass) failed++;
  console.log(`${r.pass ? "PASS" : "FAIL"}  ${r.name}${r.detail ? "  -- " + r.detail : ""}`);
}
console.log(failed ? `CHECK FAIL (${failed} of ${results.length} checks failed)` : `CHECK PASS (${results.length} checks)`);
process.exit(failed ? 1 : 0);
