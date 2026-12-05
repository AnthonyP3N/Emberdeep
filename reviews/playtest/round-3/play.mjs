// QA round-3 real-keys playtest for Emberdeep (task 09): the round-2 script (task 08) copied unchanged.
// Run from the project folder:   node reviews/playtest/round-3/play.mjs   (output goes to this script's own folder)
// Round 2: the round-1 coverage, plus re-tests of QA-01..QA-06 (search "QA-0").
// Opens output/game/index.html from file://, plays it with real key presses
// (page.keyboard.press) and right-clicks, saves screenshots r*.png next to this
// file, writes play-report.json, prints one PASS/FAIL/INFO line per check, then
// "PLAY PASS (n checks)" or "PLAY FAIL (k of n checks failed)".
// GAME_TEST.state() is read to verify results. GAME_TEST.newRun and the debug
// helpers (godMode, gotoFloor, setHp, setMp, place, give) are used only to stage
// situations; every game action under test is a real key press.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { chromium } from "playwright";

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, "..", "..", "..");
const gameUrl = pathToFileURL(path.join(root, "output", "game", "index.html")).href;
const LEVELS = JSON.parse(fs.readFileSync(path.join(root, "output", "levels.json"), "utf8"));

const results = [];
const info = [];
const check = (pass, name, detail = "") => {
  results.push({ pass: !!pass, name, detail: String(detail) });
  console.log((pass ? "PASS  " : "FAIL  ") + name + (detail !== "" ? "  -- " + detail : ""));
  return !!pass;
};
const note = (name, detail) => { info.push({ name, detail: String(detail) }); console.log("INFO  " + name + "  -- " + detail); };
const consoleErrors = [];
const pageErrors = [];
const network = [];
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const browser = await chromium.launch({ headless: true });
const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
page.on("console", (m) => { if (m.type() === "error") consoleErrors.push(m.text()); });
page.on("pageerror", (e) => pageErrors.push(String((e && e.message) || e)));
page.on("request", (r) => { const u = r.url(); if (!/^(file|data|blob|about):/i.test(u)) network.push(u); });

const shots = [];
async function shot(name) {
  await sleep(60); // let the requestAnimationFrame draw land
  await page.screenshot({ path: path.join(here, name + ".png") });
  shots.push(name + ".png");
}
const st = () => page.evaluate(() => window.GAME_TEST.state());
const key = (k) => page.keyboard.press(k);
const dbg = (fn, ...args) => page.evaluate(([fn, args]) => window.GAME_TEST.debug[fn](...args), [fn, args]);
const newRun = (seed) => page.evaluate((seed) => window.GAME_TEST.newRun(seed), seed);
const meta = () => page.evaluate(() => JSON.parse(localStorage.getItem("emberdeep.meta.v1") || "null"));
const last = (s) => s.log[s.log.length - 1];
const logText = (s) => s.log.join(" | ");
async function rightClick() {
  const box = await page.locator("#game").boundingBox();
  await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2, { button: "right" });
}
async function section(name, fn) {
  try { await fn(); } catch (e) {
    check(false, name + ": section ran without a script error", String((e && e.stack) || e).split("\n").slice(0, 2).join(" "));
  }
}

// ---- grid helpers (design 4.3: 8 directions, no corner cutting) ----
const DIRS = [[0, -1], [1, 0], [0, 1], [-1, 0], [-1, -1], [1, -1], [-1, 1], [1, 1]];
const CARD = [[1, 0], [0, 1], [-1, 0], [0, -1]];
const KEY_FOR = { "0,-1": "ArrowUp", "1,0": "ArrowRight", "0,1": "ArrowDown", "-1,0": "ArrowLeft",
  "-1,-1": "y", "1,-1": "u", "-1,1": "b", "1,1": "n" };
const keyFor = (dx, dy) => KEY_FOR[dx + "," + dy];
const isOpen = (s, x, y) => y >= 0 && y < s.map.rows && x >= 0 && x < s.map.cols && s.map.tiles[y][x] !== "#";
const canStep = (s, x, y, dx, dy) => isOpen(s, x + dx, y + dy) &&
  (!dx || !dy || (isOpen(s, x + dx, y) && isOpen(s, x, y + dy)));
const cheb = (a, b) => Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y));
const enemyAt = (s, x, y) => s.enemies.find((e) => e.x === x && e.y === y);
// Enemies staged next to the knight (the quiet seed keeps the floor's own enemies 9+ tiles away).
const near = (s, r = 5) => s.enemies.filter((e) => cheb(e, s.player) <= r);

function pathTo(s, goal, avoidEnemies = true) {
  const cols = s.map.cols;
  const start = s.player.y * cols + s.player.x;
  const g = goal.y * cols + goal.x;
  const prev = new Map([[start, -1]]);
  const q = [start];
  for (let i = 0; i < q.length && !prev.has(g); i++) {
    const idx = q[i];
    const x = idx % cols;
    const y = (idx - x) / cols;
    for (const [dx, dy] of DIRS) {
      if (!canStep(s, x, y, dx, dy)) continue;
      const n = (y + dy) * cols + x + dx;
      if (prev.has(n)) continue;
      if (avoidEnemies && n !== g && enemyAt(s, x + dx, y + dy)) continue;
      prev.set(n, idx);
      q.push(n);
    }
  }
  if (!prev.has(g)) return avoidEnemies ? pathTo(s, goal, false) : null;
  const steps = [];
  for (let c = g; prev.get(c) !== -1; c = prev.get(c)) {
    const p = prev.get(c);
    steps.unshift([(c % cols) - (p % cols), Math.floor(c / cols) - Math.floor(p / cols)]);
  }
  return steps;
}

const visited = [];
// Walk with real keys. A bump that does nothing twice (a warded Wisp in a corridor) is
// answered with an Ember Bolt (MP topped up by debug.setMp), as a player would do.
async function walkTo(goal, maxSteps = 700) {
  let lastBump = "";
  for (let i = 0; i < maxSteps; i++) {
    const s = await st();
    visited.push({ ...s.player });
    if (s.screen !== "playing") return false;
    if (s.player.x === goal.x && s.player.y === goal.y) return true;
    const steps = pathTo(s, goal);
    if (!steps || !steps.length) return false;
    const e = enemyAt(s, s.player.x + steps[0][0], s.player.y + steps[0][1]);
    const sig = e ? `${e.x},${e.y},${e.hp}` : "";
    if (e && sig === lastBump) {
      await dbg("setMp", 10);
      await key("1");
      await key("Enter");
      await sleep(260);
      lastBump = "";
      continue;
    }
    lastBump = sig;
    await key(keyFor(steps[0][0], steps[0][1]));
  }
  return false;
}

async function tileLum(tx, ty) {
  return page.evaluate(([tx, ty]) => {
    const c = document.querySelector("#game");
    const r = c.width / 960;
    const d = c.getContext("2d").getImageData(Math.round(tx * 20 * r), Math.round((68 + ty * 20) * r),
      Math.round(20 * r), Math.round(20 * r)).data;
    let sum = 0;
    for (let i = 0; i < d.length; i += 4) sum += 0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2];
    return Math.round((sum / (d.length / 4)) * 10) / 10;
  }, [tx, ty]);
}

// Trap glyph colour on a tile: counts pixels near the three Rune Trap colours (design 7.5).
async function trapColor(tx, ty) {
  return page.evaluate(([tx, ty]) => {
    const c = document.querySelector("#game");
    const r = c.width / 960;
    const d = c.getContext("2d").getImageData(Math.round(tx * 20 * r), Math.round((68 + ty * 20) * r),
      Math.round(20 * r), Math.round(20 * r)).data;
    const cols = { dormant: [0x50, 0x30, 0x40], charging: [0xff, 0x9a, 0x30], active: [0xff, 0x30, 0x30] };
    const n = { dormant: 0, charging: 0, active: 0 };
    for (let i = 0; i < d.length; i += 4) {
      for (const [k, v] of Object.entries(cols)) {
        if (Math.abs(d[i] - v[0]) <= 12 && Math.abs(d[i + 1] - v[1]) <= 12 && Math.abs(d[i + 2] - v[2]) <= 12) n[k]++;
      }
    }
    const best = Object.entries(n).sort((a, b) => b[1] - a[1])[0];
    return best[1] >= 12 ? best[0] : "none";
  }, [tx, ty]);
}

// Every open tile (not the exit or the knight) showing a Rune Trap glyph colour.
async function scanTraps() {
  return page.evaluate(() => {
    const s = window.GAME_TEST.state(), m = s.map;
    const c = document.querySelector("#game");
    const r = c.width / 960;
    const img = c.getContext("2d").getImageData(0, 0, c.width, c.height);
    const cols = { dormant: [0x50, 0x30, 0x40], charging: [0xff, 0x9a, 0x30], active: [0xff, 0x30, 0x30] };
    const out = [];
    for (let y = 0; y < m.rows; y++) for (let x = 0; x < m.cols; x++) {
      if (m.tiles[y][x] === "#" || (x === s.exit.x && y === s.exit.y) || (x === s.player.x && y === s.player.y)) continue;
      const n = { dormant: 0, charging: 0, active: 0 };
      const x0 = Math.round(x * 20 * r), y0 = Math.round((68 + y * 20) * r), w = Math.round(20 * r);
      for (let py = y0; py < y0 + w; py++) for (let px = x0; px < x0 + w; px++) {
        const i = (py * img.width + px) * 4, d = img.data;
        for (const [k, v] of Object.entries(cols)) {
          if (Math.abs(d[i] - v[0]) <= 12 && Math.abs(d[i + 1] - v[1]) <= 12 && Math.abs(d[i + 2] - v[2]) <= 12) n[k]++;
        }
      }
      const best = Object.entries(n).sort((a, b) => b[1] - a[1])[0];
      if (best[1] >= 12) out.push({ x, y, c: best[0] });
    }
    return out;
  });
}

// In-page helpers for seed searches and sweeps (re-installed after every navigation).
async function installQa() {
  await page.waitForFunction(() => !!window.GAME_TEST);
  await page.evaluate(() => {
    const open = (m, x, y) => y >= 0 && y < m.rows && x >= 0 && x < m.cols && m.tiles[y][x] !== "#";
    const canStep = (m, x, y, dx, dy) => open(m, x + dx, y + dy) && (!dx || !dy || (open(m, x + dx, y) && open(m, x, y + dy)));
    const D8 = [[0, -1], [1, 0], [0, 1], [-1, 0], [-1, -1], [1, -1], [-1, 1], [1, 1]];
    const D4 = D8.slice(0, 4);
    function bfs(m, from, dirs, blocked) {
      const dist = new Int16Array(m.cols * m.rows).fill(-1);
      const prev = new Int32Array(m.cols * m.rows).fill(-1);
      const q = [from.y * m.cols + from.x];
      dist[q[0]] = 0;
      for (let i = 0; i < q.length; i++) {
        const x = q[i] % m.cols, y = (q[i] - x) / m.cols;
        for (const [dx, dy] of dirs) {
          if (!(dirs === D8 ? canStep(m, x, y, dx, dy) : open(m, x + dx, y + dy))) continue;
          const n = (y + dy) * m.cols + x + dx;
          if (dist[n] >= 0 || (blocked && blocked.has(n))) continue;
          dist[n] = dist[q[i]] + 1; prev[n] = q[i]; q.push(n);
        }
      }
      return { dist, prev, list: q };
    }
    function roomRect(m, x, y) {
      let x0 = x, x1 = x, y0 = y, y1 = y, changed = true;
      const colOpen = (cx) => { for (let yy = y0; yy <= y1; yy++) if (!open(m, cx, yy)) return false; return true; };
      const rowOpen = (cy) => { for (let xx = x0; xx <= x1; xx++) if (!open(m, xx, cy)) return false; return true; };
      while (changed) {
        changed = false;
        if (colOpen(x0 - 1)) { x0--; changed = true; }
        if (colOpen(x1 + 1)) { x1++; changed = true; }
        if (rowOpen(y0 - 1)) { y0--; changed = true; }
        if (rowOpen(y1 + 1)) { y1++; changed = true; }
      }
      return { x0, x1, y0, y1, w: x1 - x0 + 1, h: y1 - y0 + 1 };
    }
    const inRect = (r, p) => p.x >= r.x0 && p.x <= r.x1 && p.y >= r.y0 && p.y <= r.y1;
    // a room tile lies in some fully open 3x3 block (1-wide corridors never do)
    const inRoom3 = (m, x, y) => { for (let cy = y - 1; cy <= y + 1; cy++) for (let cx = x - 1; cx <= x + 1; cx++) { let ok = true; for (let yy = cy - 1; yy <= cy + 1; yy++) for (let xx = cx - 1; xx <= cx + 1; xx++) if (!open(m, xx, yy)) ok = false; if (ok) return true; } return false; };
    const cheb = (a, b) => Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y));
    function arena(s) {
      const w = s.enemies.find((e) => e.type === "Heart Warden");
      if (!w) return null;
      const o = { x: Math.sign(w.x - s.exit.x), y: Math.sign(w.y - s.exit.y) };
      const A = [1, 2, 3, 4].map((k) => ({ x: w.x + k * o.x, y: w.y + k * o.y }));
      const L = { x: w.x - o.x, y: w.y - o.y };
      const m = s.map;
      const alc = bfs(m, s.exit, D4, new Set([w.y * m.cols + w.x]));
      const alcove = alc.list.map((i) => ({ x: i % m.cols, y: Math.floor(i / m.cols) }));
      return { w, o, A, L, alcove };
    }
    window.__qa = { open, canStep, bfs, roomRect, inRect, inRoom3, cheb, arena, D8, D4 };
  });
}

let s;

// ======================= 1. Title screen, legend, help, title keys =======================
await section("title", async () => {
  await page.goto(gameUrl);
  await installQa();
  s = await st();
  check(s.screen === "title", "page opens on the title screen (file://)", "screen=" + s.screen);
  const autoSeed = s.seed;
  await shot("r01-title");
  const t0 = Date.now();
  await key("?");
  note("first trusted key press latency (audio context start)", (Date.now() - t0) + " ms");
  s = await st();
  check(s.screen === "title" && s.seed === autoSeed, "'?' on the title opens help without typing into the seed box", "seed=" + s.seed);
  await shot("r02-help-on-title");
  await key("x");
  s = await st();
  check(s.seed === autoSeed, "the key that closes help ('x') is swallowed (not typed into the seed)", "seed=" + s.seed);
  const m0 = await meta();
  await key("Shift+M");
  const m1 = await meta();
  await key("Shift+M");
  const m2 = await meta();
  check(m1 && m1.muted === true && m2 && m2.muted === false, "Shift+M on the title toggles sound (stored muted true then false)",
    `before=${m0 && m0.muted} after1=${m1 && m1.muted} after2=${m2 && m2.muted}`);
  for (const ch of "r1qam") await key(ch);
  s = await st();
  const m3 = await meta();
  check(s.seed === "R1QAM" && m3.muted === false, "plain 'm' on the title types M into the seed and does not mute (dev assumption)", "seed=" + s.seed);
  await shot("r03-title-typed-seed");
  await key("Enter");
  s = await st();
  check(s.screen === "playing" && s.seed === "R1QAM" && s.floor === 1 && s.turn === 0,
    "Enter starts Floor 1 with the typed seed", `screen=${s.screen} seed=${s.seed}`);
  check(s.hp === 10 && s.maxHp === 10 && s.mp === 6 && s.maxMp === 10 && s.resource === 300,
    "start meters HP 10/10, MP 6/10, Torch 300 (design 6.1)", `hp ${s.hp}/${s.maxHp} mp ${s.mp}/${s.maxMp} torch ${s.resource}`);
  check(JSON.stringify(s.spells) === JSON.stringify([{ slot: 0, name: "Ember Bolt", cost: 3 }, { slot: 1, name: "Shadow Step", cost: 4 }]),
    "state().spells lists Ember Bolt 3 and Shadow Step 4 at start", JSON.stringify(s.spells));
  await shot("r04-floor1-start-hud");
});

// ======================= 2. Idle, waits, Torch, wall/no-op keys =======================
await section("idle and wait", async () => {
  const a = JSON.stringify(await st());
  await sleep(1500);
  const b = JSON.stringify(await st());
  check(a === b, "nothing changes while idle for 1.5 s (G3, AC-05)");
  for (const k of ["Space", "."]) {
    const before = await st();
    await key(k);
    const after = await st();
    check(after.turn === before.turn + 1 && after.mp === Math.min(10, before.mp + 1) && after.resource === before.resource - 1 &&
      after.player.x === before.player.x && after.player.y === before.player.y,
      `'${k}' waits: +1 turn, +1 MP, -1 Torch (AC-07, R7)`, `mp ${before.mp}->${after.mp} torch ${before.resource}->${after.resource}`);
  }
});

// ======================= 2b. All 16 movement keys =======================
await section("movement keys", async () => {
  const DELTA = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0], w: [0, -1], s: [0, 1],
    a: [-1, 0], d: [1, 0], k: [0, -1], j: [0, 1], h: [-1, 0], l: [1, 0], y: [-1, -1], u: [1, -1], b: [-1, 1], n: [1, 1] };
  const pairs = [["ArrowUp", "ArrowDown"], ["ArrowLeft", "ArrowRight"], ["w", "s"], ["a", "d"], ["k", "j"], ["h", "l"], ["y", "n"], ["u", "b"]];
  const fails = [];
  let tested = 0;
  for (const pair of pairs) for (const k of pair) {
    const b = await st();
    const [dx, dy] = DELTA[k];
    if (!canStep(b, b.player.x, b.player.y, dx, dy) || enemyAt(b, b.player.x + dx, b.player.y + dy) ||
        b.items.some((it) => it.x === b.player.x + dx && it.y === b.player.y + dy)) continue;
    await key(k);
    const a = await st();
    tested++;
    if (a.player.x !== b.player.x + dx || a.player.y !== b.player.y + dy || a.turn !== b.turn + 1) fails.push(k);
  }
  check(!fails.length && tested >= 14, "Arrows, WASD, h j k l and y u b n each move 1 tile and cost 1 turn", `${tested} keys tested` + (fails.length ? ", failed " + fails.join(" ") : ""));
});

// ======================= seed searches (staging only) =======================
const quiet = await page.evaluate(() => {
  const T = window.GAME_TEST, Q = window.__qa;
  for (let i = 0; i < 600; i++) {
    const seed = "QAQ" + i;
    T.newRun(seed);
    const s = T.state(), m = s.map, p = s.player;
    const d8 = Q.bfs(m, p, Q.D8).dist;
    if (s.enemies.some((e) => Q.cheb(e, p) <= 8 || d8[e.y * m.cols + e.x] < 14)) continue;
    if (!Q.D8.every(([dx, dy]) => Q.open(m, p.x + dx, p.y + dy))) continue;
    if (s.items.some((it) => Q.cheb(it, p) <= 5)) continue;
    let line = null;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      let ok = true;
      for (let k = 1; k <= 5; k++) if (!Q.open(m, p.x + k * dx, p.y + k * dy)) ok = false;
      if (ok) { line = { dx, dy }; break; }
    }
    if (!line) continue;
    return { seed, line };
  }
  return null;
});
check(!!quiet, "staging: found a quiet Floor 1 seed (no enemy within 8 tiles, 5-tile straight line from the start)", JSON.stringify(quiet));
const Q = quiet || { seed: "QAQ0", line: { dx: 1, dy: 0 } };
const perp = { dx: Q.line.dy, dy: Q.line.dx };

async function quietRun() {
  await newRun(Q.seed);
  await sleep(80);
  return st();
}

// ======================= 3. Fight: hit, shake, 1 s later; melee MP =======================
await section("fight", async () => {
  s = await quietRun();
  const p = s.player;
  check(await dbg("place", "Grave Rat", p.x + 1, p.y), "staged an awake Grave Rat next to the knight");
  const before = await st();
  const t0 = Date.now();
  await key(".");
  const hit = await st();
  await page.screenshot({ path: path.join(here, "r05-hit.png") });
  shots.push("r05-hit.png");
  check(hit.hp === before.hp - 1 && /bites you for 1/.test(logText(hit)), "the adjacent rat bites for exactly 1 (R1)", `hp ${before.hp}->${hit.hp}`);
  check(hit.fx.active > 0, "right after the hit effects are running (flash / -1 / shake)", JSON.stringify(hit.fx));
  await sleep(Math.max(0, 300 - (Date.now() - t0)));
  const at300 = await st();
  check(at300.fx.shake === 0, "screen shake is exactly 0 by 300 ms after the hit (AC-16: 0 within 250 ms)", JSON.stringify(at300.fx) + " at " + (Date.now() - t0) + " ms");
  await sleep(Math.max(0, 1000 - (Date.now() - t0)));
  await shot("r06-hit-plus-1s");
  const later = await st();
  check(later.fx.shake === 0 && later.fx.active === 0, "1 s after the hit: shake 0 and no effect running", JSON.stringify(later.fx));
  const mp0 = later.mp;
  await key("ArrowRight");
  const k = await st();
  check(!near(k).length && /slay the Grave Rat/.test(logText(k)) && k.mp === Math.min(10, mp0 + 2) && k.turn === later.turn + 1,
    "bump melee kills the 2-HP rat with the 2-dmg sword and gives +2 MP (AC-07)", `mp ${mp0}->${k.mp}; ${last(k)}`);
});

// ======================= 4. Spells: preview, Esc, right-click, cast, MP =======================
async function cancelChecks(slotKey, name) {
  const b = await st();
  await key(slotKey);
  const t = await st();
  check(t.screen === "targeting" && t.mp === b.mp && t.turn === b.turn, `'${slotKey}' enters TARGETING for ${name} (no MP or turn spent)`, `screen=${t.screen}`);
  await shot("r07-preview-" + name.toLowerCase().replace(/ /g, "-"));
  await key("Escape");
  const e = await st();
  check(e.screen === "playing" && e.mp === b.mp && e.turn === b.turn, `Esc cancels ${name} with no MP or turn spent (AC-08)`, `mp ${b.mp}->${e.mp} turn ${b.turn}->${e.turn}`);
  await key(slotKey);
  await rightClick();
  const r = await st();
  check(r.screen === "playing" && r.mp === b.mp && r.turn === b.turn, `right-click cancels ${name} with no MP or turn spent`, `screen=${r.screen} mp ${r.mp} turn ${r.turn}`);
  return b;
}
await section("spells", async () => {
  // Ember Bolt: two rats on one line; the bolt must stop at the first.
  s = await quietRun();
  await key("3");
  let n = await st();
  check(n.screen === "playing" && n.turn === 0 && last(n) === "You have not learned that spell.", "an unlearned spell key logs 'You have not learned that spell.' (no turn)", last(n));
  await dbg("setMp", 2);
  await key("1");
  n = await st();
  check(n.screen === "playing" && n.turn === 0 && last(n) === "Not enough MP (3 needed).", "Ember Bolt with 2 MP: no targeting, no turn, log says why", last(n));
  await dbg("setMp", 10);
  const p = n.player, d = Q.line;
  await dbg("place", "Grave Rat", p.x + 2 * d.dx, p.y + 2 * d.dy);
  await dbg("place", "Grave Rat", p.x + 3 * d.dx, p.y + 3 * d.dy);
  const b = await cancelChecks("1", "Ember Bolt");
  await key("1");
  await key("1"); // same key confirms
  await key(keyFor(-d.dx, -d.dy)); // pressed during the 200 ms bolt: must be ignored
  await sleep(300);
  let a = await st();
  const r2 = a.enemies.find((e) => e.x === p.x + 3 * d.dx && e.y === p.y + 3 * d.dy);
  check(a.mp === b.mp - 3 && a.turn === b.turn + 1, "casting Ember Bolt spends exactly 3 MP and 1 turn", `mp ${b.mp}->${a.mp} turn ${b.turn}->${a.turn}`);
  check(a.player.x === p.x && a.player.y === p.y, "a movement key pressed during the bolt animation is ignored (AC-05)", `player ${a.player.x},${a.player.y}`);
  check(near(a).length === 1 && near(a)[0].hp === 2 && /slay the Grave Rat/.test(logText(a)) && (r2 || cheb(near(a)[0], p) === 2),
    "Ember Bolt auto-aims at the nearest rat on a line, kills it (4 dmg) and stops there: the rat behind is untouched", JSON.stringify(near(a)));

  // Shadow Step: invalid tile keeps TARGETING; valid tile 4 away teleports.
  s = await quietRun();
  await dbg("setMp", 10);
  const b2 = await cancelChecks("2", "Shadow Step");
  await key("2");
  for (let i = 0; i < 9; i++) await key("y");
  const cx = Math.max(0, p.x - 4), cy = Math.max(0, p.y - 4);
  if (!isOpen(b2, cx, cy)) {
    await key("Enter");
    const inv = await st();
    check(inv.screen === "targeting" && inv.mp === b2.mp && last(inv) === "No footing there.", "Shadow Step on a wall: 'No footing there.', stays in TARGETING, no MP", last(inv));
  } else note("Shadow Step invalid tile", "corner tile was open; invalid-target check skipped");
  const tgt = { x: p.x + 4 * d.dx, y: p.y + 4 * d.dy };
  let ox = tgt.x - cx, oy = tgt.y - cy;
  while (ox > 0 && oy > 0) { await key("n"); ox--; oy--; }
  while (ox-- > 0) await key("l");
  while (oy-- > 0) await key("j");
  await shot("r08-shadow-step-cursor");
  await key("Enter");
  await sleep(250);
  a = await st();
  check(a.player.x === tgt.x && a.player.y === tgt.y && a.mp === b2.mp - 4 && a.turn === b2.turn + 1,
    "Shadow Step to a visible empty tile 4 away teleports there for exactly 4 MP and 1 turn", `player ${a.player.x},${a.player.y} target ${tgt.x},${tgt.y} mp ${b2.mp}->${a.mp}`);

  // Frost Ward: rat + wisp adjacent; 3 dmg, ward breaks, stun 2.
  s = await quietRun();
  await dbg("give", "Frost Ward");
  await dbg("give", "Mending Light");
  await dbg("setMp", 10);
  n = await st();
  check(n.spells.map((x) => x.name + ":" + x.cost).join(",") === "Ember Bolt:3,Shadow Step:4,Frost Ward:5,Mending Light:4",
    "the Frost Ward and Mending Light tomes add spells 3 and 4 with costs 5 and 4", JSON.stringify(n.spells));
  await dbg("place", "Grave Rat", p.x + 1, p.y + 1);
  await dbg("place", "Warded Wisp", p.x - 1, p.y);
  const b3 = await cancelChecks("3", "Frost Ward");
  await key("3");
  await key("3");
  await sleep(300);
  a = await st();
  const wisp = near(a).find((e) => e.type === "Warded Wisp");
  check(a.mp === b3.mp - 5 && a.turn === b3.turn + 1 && near(a).length === 1 && wisp && wisp.hp === 2 && /ward breaks/.test(logText(a)),
    "Frost Ward: 5 MP, kills the adjacent rat, 3 dmg to the Wisp and breaks its ward", `mp ${b3.mp}->${a.mp}; ${JSON.stringify(near(a))}`);
  const hpF = a.hp;
  await key(".");
  const w1 = await st();
  await key(".");
  const w2 = await st();
  check(a.hp === b3.hp && w1.hp === hpF && w2.hp === hpF - 2, "the stunned Wisp loses 2 actions (no damage on the cast turn and the next), then burns for 2",
    `hp cast ${a.hp}, +1 ${w1.hp}, +2 ${w2.hp}`);
  await key("ArrowLeft");
  a = await st();
  check(!near(a).length && /slay the Warded Wisp/.test(logText(a)), "after the spell the unwarded Wisp takes melee damage (2 HP left -> slain)", last(a));

  // Mending Light: +3 HP.
  await dbg("setMp", 10);
  await dbg("setHp", 5);
  const b4 = await cancelChecks("4", "Mending Light");
  await key("4");
  await key("Enter");
  await sleep(300);
  a = await st();
  check(a.hp === 8 && a.mp === b4.mp - 4 && a.turn === b4.turn + 1, "Mending Light: +3 HP (5 -> 8) for exactly 4 MP and 1 turn", `hp ${a.hp} mp ${b4.mp}->${a.mp}`);
});

// ======================= 5. Items from the floor: pickup, use, full pack, G =======================
const itemSeed = await page.evaluate(() => {
  const T = window.GAME_TEST, Q = window.__qa;
  for (let i = 0; i < 600; i++) {
    const seed = "QAI" + i;
    T.newRun(seed);
    const s = T.state();
    const pots = s.items.filter((it) => it.category === "potion").length;
    const scr = s.items.filter((it) => it.category === "scroll").length;
    if (pots >= 1 && scr >= 1 && pots + scr >= 3 && !s.enemies.some((e) => Q.cheb(e, s.player) <= 7)) return seed;
  }
  return null;
});
await section("floor items", async () => {
  check(!!itemSeed, "staging: found a Floor 1 seed with a potion, a scroll and a third unknown item", itemSeed);
  await newRun(itemSeed);
  await dbg("godMode", true); // only so the walk cannot die; the rats still bite for 0
  for (const cat of ["potion", "scroll"]) {
    s = await st();
    if (!s.inventory.some((it) => it.category === cat)) {
      const target = s.items.filter((it) => it.category === cat).sort((a, b) => cheb(a, s.player) - cheb(b, s.player))[0];
      for (let i = 0; i < 300; i++) {
        const c = await st();
        const steps = pathTo(c, target);
        if (!steps || steps.length <= 1) break;
        await key(keyFor(steps[0][0], steps[0][1]));
      }
      const before = await st();
      const step = pathTo(before, target);
      await key(keyFor(step[0][0], step[0][1]));
      const a = await st();
      const got = a.inventory.find((it) => it.category === cat);
      check(got && a.inventory.length === before.inventory.length + 1 && a.turn === before.turn + 1 &&
        a.log.some((l) => /^You pick up (a |an )?(Scroll '|[A-Z][a-z]+ Potion)/.test(l)),
        `stepping on an unknown ${cat} picks it up as part of the move (no extra turn) and logs it`, logText(a));
      // QA-06: design 8.2 "You pick up an Amber Potion." (article a/an by the first letter)
      const want = got ? "You pick up " + (/^[aeiou]/i.test(got.name) ? "an " : "a ") + got.name + "." : "";
      check(got && a.log.includes(want), `QA-06: the ${cat} pickup log reads '${want}' (design 8.2)`, logText(a));
    }
    const a = await st();
    const got = a.inventory.find((it) => it.category === cat);
    check(got && got.known === false, `the picked-up ${cat} is not identified (design 8.4)`, JSON.stringify(got));
  }
  s = await st();
  await key("i");
  await shot("r09-pack-open");
  await key("Escape");
  for (const cat of ["potion", "scroll"]) {
    const b = await st();
    const it = b.inventory.find((x) => x.category === cat && !x.known);
    if (!it) { check(false, `an unknown ${cat} is still in the pack to use`); continue; }
    await key(cat === "potion" ? "i" : "e");
    await key(String(it.slot + 1));
    const a = await st();
    await key("Escape");
    const idLine = a.log.find((l) => l.startsWith(it.name + " is ") && /IDENTIFIED!$/.test(l)) || "";
    check(a.turn === b.turn + 1 && /^You (drink|read) /.test(a.log.find((l) => /^You (drink|read) /.test(l)) || "") && idLine,
      `using the unknown ${cat} (${cat === "potion" ? "I" : "E"} + ${it.slot + 1}) takes 1 turn and logs '<name> is <type> - IDENTIFIED!'`, idLine || logText(a));
    note(`floor ${cat} identified`, idLine);
  }
  await shot("r10-after-use-identified");
  // Full pack: step on a floor item, it stays and is not identified; G uses it on the spot.
  s = await st();
  let floorItem = s.items.find((it) => (it.category === "potion" || it.category === "scroll") && !it.known);
  if (!floorItem) {
    note("full-pack test", "no unknown item left on Floor 1; using Floor 2");
    await dbg("gotoFloor", 2);
    s = await st();
    floorItem = s.items.find((it) => (it.category === "potion" || it.category === "scroll") && !it.known);
  }
  if (check(!!floorItem, "an unknown floor item is available for the full-pack test")) {
    for (let i = 0; i < 5; i++) await key("."); // let any Confusion from the drink run out
    while ((await st()).inventory.length < 6) await dbg("give", "Oil Flask");
    for (let i = 0; i < 300; i++) {
      const c = await st();
      const step = pathTo(c, floorItem);
      if (!step || step.length <= 1) break;
      await key(keyFor(step[0][0], step[0][1]));
    }
    const c = await st();
    const step = pathTo(c, floorItem);
    await key(keyFor(step[0][0], step[0][1]));
    const on = await st();
    const still = on.items.find((it) => it.x === floorItem.x && it.y === floorItem.y);
    check(on.player.x === floorItem.x && on.player.y === floorItem.y && still && still.known === false && last(on) === "Pack full. G uses it here.",
      "with a full pack, stepping on an item leaves it there unidentified: 'Pack full. G uses it here.'", last(on));
    await key("g");
    const g = await st();
    const gone = !g.items.some((it) => it.x === floorItem.x && it.y === floorItem.y);
    check(gone && g.turn === on.turn + 1 && /IDENTIFIED!/.test(logText(g)), "G on it with a full pack uses it on the spot (1 turn) and identifies it (design 8.4)", logText(g));
  }
  await dbg("godMode", false);
});

// ======================= 5b. Pack mode after a use =======================
await section("pack mode", async () => {
  // QA-02: a successful use closes the pack; the next number key is a spell again.
  s = await quietRun();
  for (let i = 0; i < 3; i++) await dbg("give", "Oil Flask");
  await dbg("setMp", 10);
  const b = await st();
  await key("i");
  await key("1");
  const a = await st();
  await key("2");
  const c = await st();
  await shot("r10b-pack-closed-after-use");
  check(a.turn === b.turn + 1 && a.inventory.length === b.inventory.length - 1 &&
    c.screen === "targeting" && c.turn === a.turn && c.mp === a.mp && c.inventory.length === a.inventory.length,
    "QA-02: after I + 1 uses an item, '2' enters Shadow Step targeting (no turn, no MP, no second item used)",
    `I+1: turn ${b.turn}->${a.turn}, pack ${b.inventory.length}->${a.inventory.length}; then '2': screen ${c.screen}, turn ${c.turn}, mp ${c.mp}, pack ${c.inventory.length}`);
  await key("Escape");
  const d0 = await st();
  await key("e");
  await key("2");
  const d1 = await st();
  await key("2");
  const d2 = await st();
  check(d1.turn === d0.turn + 1 && d1.inventory.length === d0.inventory.length - 1 && d2.screen === "targeting" && d2.inventory.length === d1.inventory.length,
    "QA-02: the same after E + 2 (the pack closes; '2' aims Shadow Step)",
    `E+2: turn ${d0.turn}->${d1.turn}, pack ${d0.inventory.length}->${d1.inventory.length}; then '2': screen ${d2.screen}, pack ${d2.inventory.length}`);
  await key("Escape");
  const e0 = await st();
  const left = e0.inventory[0];
  await key("i");
  await key("5");
  const e1 = await st();
  await key(String(left.slot + 1));
  const e2 = await st();
  check(e1.turn === e0.turn && e1.inventory.length === e0.inventory.length && e2.inventory.length === e0.inventory.length - 1 && e2.turn === e0.turn + 1,
    "an empty pack slot does nothing (no turn) and the pack stays open for a real item (design 3)",
    `I+5: turn ${e0.turn}->${e1.turn}; then ${left.slot + 1}: pack ${e0.inventory.length}->${e2.inventory.length}, turn ${e2.turn}`);
});

// ======================= 6. Throw: first enemy, no identify, scrolls refuse =======================
await section("throw", async () => {
  s = await quietRun();
  const p = s.player, d = Q.line;
  const slot = await dbg("give", "Haste");
  await dbg("place", "Grave Rat", p.x + 2 * d.dx, p.y + 2 * d.dy);
  await dbg("place", "Grave Rat", p.x + 3 * d.dx, p.y + 3 * d.dy);
  let b = await st();
  check(b.inventory[0] && b.inventory[0].known === false && b.inventory[0].throwable === true, "a given potion is unknown and throwable", JSON.stringify(b.inventory[0]));
  await key("t");
  await key(String(slot + 1));
  let t = await st();
  check(t.screen === "targeting" && t.turn === b.turn, "T then the potion's number enters throw aiming (no turn)", "screen=" + t.screen);
  await key("Escape");
  t = await st();
  check(t.screen === "playing" && t.inventory.length === 1 && t.turn === b.turn, "Esc cancels the throw; the potion stays in the pack");
  await key("t");
  await key(String(slot + 1));
  await key(keyFor(d.dx, d.dy));
  await shot("r11-throw-aim");
  await key("t");
  await sleep(300);
  const a = await st();
  const r1 = a.enemies.find((e) => e.x === p.x + 2 * d.dx && e.y === p.y + 2 * d.dy) || a.enemies.find((e) => cheb(e, p) <= 2);
  const r2 = a.enemies.find((e) => e.x === p.x + 3 * d.dx && e.y === p.y + 3 * d.dy) || null;
  check(a.turn === b.turn + 1 && a.inventory.length === 0 && /The potion shatters\. The splash shudders\./.test(logText(a)),
    "the throw costs 1 turn, destroys the potion and logs the splash clue without the name", logText(a));
  check(near(a).length === 2 && near(a).filter((e) => e.hp === 1).length === 1 && near(a).filter((e) => e.hp === 2).length === 1,
    "the potion stops at the first rat (2 -> 1 HP); the rat behind it is untouched (AC-18)", JSON.stringify(near(a)));
  check(!/IDENTIFIED/.test(logText(a)), "throwing does not identify (design 8.4, rules.throwIdentifies false)", logText(a));
  const again = await dbg("give", "Haste");
  const a2 = await st();
  check(a2.inventory.find((x) => x.slot === again).known === false, "after the throw a new Haste potion is still unknown");
  const rules = await page.evaluate(() => window.GAME_TEST.rules);
  check(rules.hasThrow === true && rules.throwIdentifies === false && rules.throwRange === 6, "GAME_TEST.rules matches design 8.4", JSON.stringify(rules));
  // Scroll cannot be thrown.
  const ss = await dbg("give", "Rust");
  b = await st();
  await key("t");
  await key(String(ss + 1));
  t = await st();
  check(t.turn === b.turn && t.inventory.length === b.inventory.length && last(t) === "Only potions can be thrown.", "T + a scroll: 'Only potions can be thrown.' (no turn, scroll kept)", last(t));
  await rightClick();
  // Mana Surge thrown at a warded Wisp breaks the ward (R6 niche).
  s = await quietRun();
  const ms = await dbg("give", "Mana Surge");
  await dbg("place", "Warded Wisp", p.x + 2 * d.dx, p.y + 2 * d.dy);
  await key("t");
  await key(String(ms + 1));
  await key(keyFor(d.dx, d.dy));
  await key("Enter");
  await sleep(300);
  const w = await st();
  check(/ward breaks/.test(logText(w)) && /crackles with mana/.test(logText(w)) && near(w)[0] && near(w)[0].hp === 4,
    "a thrown Mana Surge hits the Wisp for 1 and breaks its ward (counts as a spell hit)", logText(w));
});

// ======================= 7. Every item effect through real keys (design 8.1) =======================
// The pack stays open after a use (see the pack-mode INFO line), so close it with Esc like a player would.
async function useSlot(slot, k = "i") { await key(k); await key(String(slot + 1)); const a = await st(); await key("Escape"); return a; }
await section("item effects", async () => {
  // Mend Wounds
  s = await quietRun();
  let sl = await dbg("give", "Mend Wounds");
  await dbg("setHp", 5);
  let a = await useSlot(sl);
  check(a.hp === 9 && /is Mend Wounds - IDENTIFIED!/.test(logText(a)), "Mend Wounds: +4 HP (5 -> 9), identified on use", `hp ${a.hp}`);
  sl = await dbg("give", "Mend Wounds");
  const named = (await st()).inventory.find((x) => x.slot === sl);
  check(named.known === true && named.name === "Potion of Mend Wounds", "identification covers every later copy of the type", named.name);
  await dbg("setHp", 10);
  a = await useSlot(sl);
  check(a.maxHp === 11 && a.hp === 11, "Mend Wounds at full HP: max HP 10 -> 11 and full heal", `hp ${a.hp}/${a.maxHp}`);
  // Mana Surge
  sl = await dbg("give", "Mana Surge");
  await dbg("setMp", 3);
  a = await useSlot(sl);
  check(a.mp === 8, "Mana Surge: +5 MP (3 -> 8)", `mp ${a.mp}`);
  // Haste: an adjacent rat acts only on every second turn for 6 turns.
  s = await quietRun();
  const p = s.player;
  sl = await dbg("give", "Haste");
  await dbg("place", "Grave Rat", p.x + 1, p.y);
  const hps = [];
  let prev = (await st()).hp;
  a = await useSlot(sl);
  hps.push(prev - a.hp); prev = a.hp;
  for (let i = 0; i < 6; i++) { await key("."); a = await st(); hps.push(prev - a.hp); prev = a.hp; }
  check(hps.join(",") === "0,1,0,1,0,1,1", "Haste: the adjacent rat bites on turns 2, 4 and 6 only, then every turn again (design 8.1)", "bites per turn " + hps.join(","));
  // Confusion: 4 mirrored moves, then normal.
  s = await quietRun();
  sl = await dbg("give", "Confusion");
  a = await useSlot(sl);
  const start = { ...a.player };
  const seq = [];
  const pressSeq = [[1, 0], [-1, 0], [1, 0], [-1, 0], [1, 0]];
  for (const [dx, dy] of pressSeq) {
    const b = await st();
    await key(keyFor(dx, dy));
    const c = await st();
    seq.push((c.player.x - b.player.x) + "," + (c.player.y - b.player.y));
  }
  check(seq.join(" ") === "-1,0 1,0 -1,0 1,0 1,0", "Confusion: the next 4 moves are mirrored, the 5th is normal (design 8.1: 4 turns)", "moves " + seq.join(" ") + " from " + start.x + "," + start.y);
  // Stoneskin: hits deal 2 less.
  s = await quietRun();
  sl = await dbg("give", "Stoneskin");
  await dbg("place", "Grave Rat", p.x + 1, p.y);
  a = await useSlot(sl, "e");
  check(a.hp === 10 && /bites you for 0/.test(logText(a)), "Stoneskin: the rat's 1-dmg bite deals 0 on the read turn", logText(a));
  // Thunderclap: 2 self dmg, 3 to adjacent, never below 1 HP.
  s = await quietRun();
  sl = await dbg("give", "Thunderclap");
  await dbg("place", "Grave Rat", p.x + 1, p.y);
  a = await useSlot(sl, "e");
  check(a.hp === 8 && !near(a).length, "Thunderclap: 2 dmg to self (10 -> 8) and 3 to the adjacent rat (slain)", `hp ${a.hp}`);
  sl = await dbg("give", "Thunderclap");
  await dbg("setHp", 1);
  a = await useSlot(sl, "e");
  check(a.hp === 1 && a.screen === "playing", "Thunderclap at 1 HP leaves the knight at 1 HP (no cyanide, R2)", `hp ${a.hp} screen ${a.screen}`);
  // Rust: melee -1 (rusted Chipped Sword deals 1).
  s = await quietRun();
  sl = await dbg("give", "Rust");
  await dbg("place", "Grave Rat", p.x + 1, p.y);
  a = await useSlot(sl, "e");
  await key("ArrowRight");
  a = await st();
  const rat = near(a).find((e) => e.type === "Grave Rat");
  check(rat && rat.hp === 1 && /hit the Grave Rat for 1/.test(logText(a)), "Rust: the knight's melee drops to 1 dmg (rat 2 -> 1 HP)", logText(a));
  // Clairvoyance: the whole floor layout becomes remembered.
  s = await quietRun();
  const far = await page.evaluate(() => {
    const s = window.GAME_TEST.state(), Q = window.__qa, m = s.map;
    let best = null;
    for (let y = 1; y < m.rows - 1; y++) for (let x = 1; x < m.cols - 1; x++) {
      if (Q.open(m, x, y)) continue;
      const touches = Q.D8.some(([dx, dy]) => Q.open(m, x + dx, y + dy));
      const dd = Q.cheb({ x, y }, s.player);
      if (touches && dd > 14 && (!best || dd > best.d)) best = { x, y, d: dd };
    }
    return best;
  });
  const lumBefore = await tileLum(far.x, far.y);
  sl = await dbg("give", "Clairvoyance");
  a = await useSlot(sl, "e");
  await sleep(80);
  const lumAfter = await tileLum(far.x, far.y);
  check(lumAfter > lumBefore + 3 && /is Clairvoyance - IDENTIFIED!/.test(logText(a)), "Clairvoyance: a far, never-seen wall becomes drawn (remembered)",
    `wall ${far.x},${far.y} lum ${lumBefore} -> ${lumAfter}`);
  await shot("r12-clairvoyance");
  // Elimination: 3 scroll types known -> the 4th is identified automatically.
  s = await quietRun();
  for (const t of ["Clairvoyance", "Stoneskin", "Rust"]) { const k2 = await dbg("give", t); await useSlot(k2, "e"); }
  a = await st();
  const k4 = await dbg("give", "Thunderclap");
  const inv4 = (await st()).inventory.find((x) => x.slot === k4);
  check(/by elimination - IDENTIFIED!/.test(logText(a)) && inv4.known === true && inv4.name === "Scroll of Thunderclap",
    "after 3 scroll types are read, the 4th is identified by elimination (design 8.3 clue 4)", logText(a));
  // Disguises per seed (R3).
  const labels = await page.evaluate(() => {
    const T = window.GAME_TEST, out = [];
    for (const seed of ["DISA", "DISB", "DISC", "DISD", "DISA"]) {
      T.newRun(seed);
      T.debug.give("Mend Wounds");
      T.debug.give("Rust");
      out.push(T.state().inventory.map((x) => x.name).join(" / "));
    }
    return out;
  });
  check(labels[0] === labels[4] && new Set(labels.slice(0, 4)).size >= 3, "disguises are fixed per seed and differ between seeds (R3)", labels.join(" ; "));
});

// ======================= 8. Torch at 0: FOV 2 and 1 HP per 5 turns; Oil Flask =======================
await section("torch", async () => {
  s = await quietRun();
  const p = s.player, d = Q.line;
  const near = { x: p.x + d.dx, y: p.y + d.dy };
  const mid = { x: p.x + 4 * d.dx, y: p.y + 4 * d.dy };
  const lumNear0 = await tileLum(near.x, near.y);
  const lumMid0 = await tileLum(mid.x, mid.y);
  const warn = {};
  for (let i = 0; i < 320; i++) {
    const b = await st();
    if (b.resource === 0 || b.screen !== "playing") break;
    await key(".");
    const a = await st();
    if (torchWarn(a.resource)) warn[a.resource] = last(a);
  }
  function torchWarn(r) { return r === 100 || r === 50 || r === 0; }
  s = await st();
  check(s.resource === 0 && s.hp === 10 && s.turn === 300, "300 waits drain the Torch from 300 to 0 (1 per turn, waiting included)", `torch ${s.resource} turn ${s.turn} hp ${s.hp}`);
  check(warn[100] === "Your torch gutters." && warn[50] === "The flame is failing!" && warn[0] === "Darkness swallows you.",
    "Torch warnings at 100, 50 and 0 (design 6.1)", JSON.stringify(warn));
  await sleep(80);
  const lumNear = await tileLum(near.x, near.y);
  const lumMid = await tileLum(mid.x, mid.y);
  note("torch 0 luminance", `tile 1 away ${lumNear0} -> ${lumNear}; tile 4 away ${lumMid0} -> ${lumMid}`);
  check(lumNear > lumNear0 * 0.8 && lumMid < lumMid0 * 0.6, "at Torch 0 a tile 1 away stays lit and a tile 4 away goes dim (FOV radius 2)", `${lumNear} / ${lumMid}`);
  await shot("r13-torch-zero");
  const hp = [];
  for (let i = 0; i < 10; i++) { await key("."); hp.push((await st()).hp); }
  check(hp.join(",") === "10,10,10,9,9,9,9,9,8,8", "at Torch 0 the dark takes exactly 1 HP every 5 turns (5th and 10th dark turn)", hp.join(","));
  const o = await dbg("give", "Oil Flask");
  const a = await useSlot(o);
  await sleep(80);
  const lumMid2 = await tileLum(mid.x, mid.y);
  check(a.resource === 79 && /refill the torch/.test(logText(a)), "an Oil Flask refills +80 (0 -> 80, then -1 for the turn)", `torch ${a.resource}`);
  check(lumMid2 > lumMid * 1.5, "with the Torch relit the tile 4 away is lit again", `${lumMid} -> ${lumMid2}`);
  const o2 = await dbg("give", "Oil Flask");
  await useSlot(o2);
  const o3 = await dbg("give", "Oil Flask");
  await useSlot(o3);
  const o4 = await dbg("give", "Oil Flask");
  const c = await useSlot(o4);
  check(c.resource === 299, "Oil Flask refills cap at 300 (then -1 for the turn)", `torch ${c.resource}`);
});

// ======================= 9. Descend with the stairwell transition =======================
await section("descend", async () => {
  await newRun(Q.seed);
  await dbg("godMode", true);
  s = await st();
  const ok = await walkTo(s.exit);
  check(ok, "walked to the Floor 1 stairs with real keys (god mode only for the walk)");
  const b = await st();
  const t0 = Date.now();
  await key(">");
  const tr = await st();
  check(tr.screen === "transition" && tr.floor === 2 && tr.turn === b.turn + 1, "'>' on the stairs starts the transition to Floor 2 (1 turn)", `screen=${tr.screen}`);
  await shot("r14-transition");
  await page.waitForFunction(() => window.GAME_TEST.state().screen === "playing", null, { polling: 20, timeout: 3000 });
  const dt = Date.now() - t0;
  const f2 = await st();
  check(dt <= 1100 && f2.log[f2.log.length - 1] === "You enter the Ossuary.", "the transition ends by itself in about 0.8 s and Floor 2 logs its name", dt + " ms");
  await shot("r15-floor2");
  // Floor 2 kit: the tome is learned on step; the weapon waits for G.
  s = await st();
  const tome = s.items.find((it) => it.category === "tome");
  const weapon = s.items.find((it) => it.category === "weapon");
  if (check(tome && weapon, "Floor 2 has the guaranteed tome and weapon on the floor")) {
    await walkTo(tome);
    let a = await st();
    check(a.spells.some((x) => x.name === "Frost Ward") && a.log.includes("You learn Frost Ward (key 3).") && !a.items.some((it) => it.category === "tome"),
      "stepping on the tome learns Frost Ward at once (no pack slot)", logText(a));
    await walkTo(weapon);
    a = await st();
    check(a.log.includes("Longsword (3 dmg) here - press G to equip.") && a.items.some((it) => it.category === "weapon"),
      "stepping on the Longsword does not pick it up: 'Longsword (3 dmg) here - press G to equip.'", last(a));
    const tw = a.turn;
    await key("g");
    a = await st();
    check(a.log.includes("You equip the Longsword. The Chipped Sword crumbles.") && a.turn === tw + 1 && !a.items.some((it) => it.category === "weapon"),
      "G equips the Longsword (1 turn); the Chipped Sword crumbles", logText(a));
    await shot("r15b-longsword-equipped");
  }
  s = await st();
  const ok2 = await walkTo(s.exit);
  const on2 = await st();
  await key("Enter");
  const tr2 = await st();
  await key("Enter");
  const f3 = await st();
  check(ok2 && tr2.screen === "transition" && f3.screen === "playing" && f3.floor === 3, "Enter descends and a second Enter skips the transition at once",
    `walk ${ok2} at ${on2.player.x},${on2.player.y} exit ${on2.exit.x},${on2.exit.y}; after Enter ${tr2.screen} F${tr2.floor}; after 2nd Enter ${f3.screen} F${f3.floor}; ${logText(f3)}`);
  await dbg("godMode", false);
});

await section("shift+r in transition", async () => {
  await newRun(Q.seed);
  await dbg("godMode", true);
  s = await st();
  await walkTo(s.exit);
  await dbg("godMode", false);
  // QA-05: Shift+R also works during the stairwell transition (design 11.3).
  const m0 = await meta();
  await key(">");
  const tr = await st();
  const t0 = Date.now();
  await key("Shift+R");
  const a = await st();
  const dt = Date.now() - t0;
  await shot("r15c-shift-r-in-transition");
  const m1 = await meta();
  await sleep(1000); // the old 800 ms fade timer must not touch the new run
  const a2 = await st();
  check(tr.screen === "transition" && a.screen === "playing" && a.floor === 1 && a.turn === 0 && a.seed !== tr.seed &&
    a.hp === a.maxHp && (m1 ? m1.runs : 0) === (m0 ? m0.runs : 0) + 1,
    "QA-05: Shift+R during the transition records the run and starts Floor 1 of a new seed with full HP",
    `before: ${tr.screen} F${tr.floor} seed ${tr.seed}; after: ${a.screen} F${a.floor} turn ${a.turn} seed ${a.seed} hp ${a.hp}/${a.maxHp}; runs ${m0 ? m0.runs : 0}->${m1 ? m1.runs : 0}; ${dt} ms`);
  check(a2.screen === "playing" && a2.floor === 1 && a2.turn === 0 && a2.seed === a.seed && a2.log.length === a.log.length,
    "QA-05: 1 s later the new run is unchanged (the old fade timer did not fire into it)", `${a2.screen} F${a2.floor} turn ${a2.turn} seed ${a2.seed}; log ${logText(a2)}`);
});

// ======================= 10. MUST enemies =======================
await section("warded wisp", async () => {
  s = await quietRun();
  const p = s.player;
  await dbg("place", "Warded Wisp", p.x + 1, p.y);
  await dbg("setMp", 6);
  await shot("r16-wisp-warded");
  let b = await st();
  await key("ArrowRight");
  let a = await st();
  check(near(a)[0].hp === 5 && a.mp === 6 && /WARDED!/.test(logText(a)) && a.turn === b.turn + 1,
    "melee on a warded Wisp: 0 dmg, no MP, 'WARDED!' (AC-11)", logText(a));
  check(b.hp - a.hp === 2, "the Wisp burns for 2", `hp ${b.hp}->${a.hp}`);
  b = a;
  await key("1");
  await key("Enter");
  await sleep(300);
  a = await st();
  check(near(a)[0] && near(a)[0].hp === 1 && /ward breaks/.test(logText(a)) && a.mp === b.mp - 3, "Ember Bolt hits the Wisp for 4 and breaks the ward", logText(a));
  await shot("r17-wisp-unwarded");
  b = a;
  await key("ArrowRight");
  a = await st();
  check(!near(a).length && a.mp === b.mp + 2, "after the spell, melee works: the Wisp dies and the hit gives +2 MP", `mp ${b.mp}->${a.mp}; ${last(a)}`);
});

await section("mana leech", async () => {
  s = await quietRun();
  const p = s.player;
  await dbg("place", "Mana Leech", p.x + 1, p.y);
  await dbg("setMp", 6);
  await key(".");
  let a = await st();
  check(a.mp === 5 && a.hp === 9 && /Mana Leech bites you for 1/.test(logText(a)), "Mana Leech hit: 1 dmg and -2 MP (6 +1 wait -2 = 5)", `mp ${a.mp} hp ${a.hp}`);
  await shot("r18-leech");
  await dbg("setMp", 0);
  await key(".");
  a = await st();
  check(a.mp === 0 && a.hp === 8, "the drain never takes MP below 0 (0 +1 wait -2 -> 0)", `mp ${a.mp}`);
});

await section("gargoyle sentry", async () => {
  s = await quietRun();
  const p = s.player, d = Q.line;
  const sx = p.x + 4 * d.dx, sy = p.y + 4 * d.dy;
  await dbg("place", "Gargoyle Sentry", sx, sy);
  let b = await st();
  await key(".");
  let a = await st();
  check(a.hp === b.hp && /locks its lane/.test(logText(a)), "in its row within 6: the Sentry locks the lane and does not fire yet", last(a));
  await shot("r19-sentry-lane");
  const lp = isOpen(a, p.x + perp.dx, p.y + perp.dy) ? perp : { dx: -perp.dx, dy: -perp.dy };
  b = a;
  await key(keyFor(lp.dx, lp.dy));
  a = await st();
  check(a.hp === b.hp, "stepping out of the red lane dodges the stone bolt (D2)", `hp ${b.hp}->${a.hp}`);
  await key(keyFor(-lp.dx, -lp.dy));
  await key(".");
  b = await st();
  check(/locks its lane/.test(logText(b)), "after its cooldown the Sentry locks again");
  await key(".");
  a = await st();
  check(b.hp - a.hp === 3 && /shoots you for 3/.test(logText(a)), "staying in the locked lane: the bolt deals exactly 3 (30%)", `hp ${b.hp}->${a.hp}`);
  const sen = a.enemies.find((e) => e.type === "Gargoyle Sentry");
  check(sen && sen.x === sx && sen.y === sy, "the Sentry never moved");
});

await section("warhammer", async () => {
  s = await quietRun();
  const p = s.player;
  await dbg("give", "Warhammer");
  await dbg("place", "Gargoyle Sentry", p.x + 1, p.y + 1); // diagonal: never in its row or column
  const hits = [];
  for (let i = 0; i < 6; i++) {
    const b = await st();
    const g = near(b).find((e) => e.type === "Gargoyle Sentry");
    if (!g) break;
    await key("n");
    const a = await st();
    const g2 = near(a).find((e) => e.type === "Gargoyle Sentry");
    hits.push(g.hp - (g2 ? g2.hp : 0));
  }
  const a = await st();
  check(a.hp === 10 && hits.every((h) => h === 1 || h === 2) && hits.reduce((x, y) => x + y, 0) === 5,
    "Warhammer (2) vs the Sentry's armor 1: 1 dmg per hit, 2 after a seeded stun (stagger); the diagonal Sentry never fires", `damage per hit ${hits.join(",")}; hp ${a.hp}`);
});

// ======================= 11. Heart Warden: telegraph, slam, recover, Rust, bypass, victory =======================
const wardenSeed = await page.evaluate(() => {
  const T = window.GAME_TEST, Q = window.__qa;
  let best = null;
  for (let i = 0; i < 300; i++) {
    const seed = "QAW" + i;
    T.newRun(seed);
    T.debug.gotoFloor(5);
    const s = T.state(), m = s.map;
    const ar = Q.arena(s);
    if (!ar || !ar.A.every((t) => Q.open(m, t.x, t.y))) continue;
    const others = s.enemies.filter((e) => e !== ar.w && e.type !== "Heart Warden");
    if (others.some((e) => ar.alcove.some((t) => t.x === e.x && t.y === e.y))) continue;
    const r = Q.bfs(m, s.player, Q.D8);
    const goal = ar.A[3].y * m.cols + ar.A[3].x;
    if (r.dist[goal] < 0) continue;
    const route = [];
    for (let c = goal; c >= 0; c = r.prev[c]) route.push({ x: c % m.cols, y: Math.floor(c / m.cols) });
    const pts = route.concat(ar.A, [ar.L]);
    const gap = Math.min(99, ...others.map((e) => Math.min(...pts.map((t) => Q.cheb(t, e)))));
    if (!best || gap > best.gap) best = { seed, gap };
    if (gap >= 9) return best;
  }
  return best;
});
await section("heart warden", async () => {
  check(!!wardenSeed, "staging: found a Floor 5 seed whose route to the arena passes no other enemy within 8 tiles", JSON.stringify(wardenSeed));
  await newRun(wardenSeed.seed);
  await dbg("gotoFloor", 5);
  s = await st();
  const ar = await page.evaluate(() => window.__qa.arena(window.GAME_TEST.state()));
  const W = ar.w, o = ar.o, A = ar.A;
  check(s.enemies.filter((e) => e.type === "Heart Warden").length === 1 && W.hp === 14 && s.exit.kind === "core",
    "Floor 5 has one Heart Warden (14 HP) on the threshold of the Heartflame alcove (AC-12)", `warden ${W.x},${W.y} altar ${s.exit.x},${s.exit.y}`);
  await dbg("godMode", true);
  const ok = await walkTo(A[3]);
  check(ok, "walked to 4 tiles in front of the Warden with real keys (god mode only for the walk)");
  for (let i = 0; i < 5; i++) await key(".");
  await dbg("godMode", false);
  s = await st();
  const nearOthers = s.enemies.filter((e) => e.type !== "Heart Warden" && cheb(e, s.player) <= 7);
  note("other enemies within 7 at the arena", nearOthers.length ? JSON.stringify(nearOthers) : "none");
  await shot("r20-floor5-warden");
  const toward = keyFor(-o.x, -o.y), away = keyFor(o.x, o.y);
  const flush = async () => { for (let i = 0; i < 4; i++) await key(">"); }; // 'No stairs here.' x4, no turn
  await flush();
  s = await st();
  check(s.log.every((l) => l === "No stairs here."), "'>' off the altar logs 'No stairs here.' and spends no turn (used to clear the log)");
  const h0 = s.hp;
  await key(toward); // A4 -> A3, distance 3: no windup
  let a = await st();
  check(!/raises its fists/.test(logText(a)), "at distance 3 the Warden stays ready (no windup)");
  await key(toward); // -> A2, distance 2
  a = await st();
  check(/raises its fists/.test(logText(a)) && a.hp === h0, "at distance 2 the Warden winds up and marks the 3x3 around the knight (no damage yet)", last(a));
  await shot("r21-warden-mark-2");
  await key(".");
  a = await st();
  check(a.hp === h0, "one action later: still no damage (mark shows 1)", `hp ${a.hp}`);
  await shot("r22-warden-mark-1");
  await key(".");
  a = await st();
  check(a.hp === h0 - 4 && /slams you for 4/.test(logText(a)), "staying on the marked tiles: the slam lands 2 turns after the mark for exactly 4 (40%, R1)", `hp ${h0}->${a.hp}`);
  const h1 = a.hp;
  await key(toward); // -> A1 (adjacent)
  a = await st();
  check(/armor opens/.test(logText(a)), "the action after the slam the Warden recovers ('armor opens')", last(a));
  await shot("r23-warden-recover");
  const wh0 = a.enemies.find((e) => e.type === "Heart Warden").hp;
  const mp0 = a.mp;
  await key(toward); // bump during RECOVER
  a = await st();
  const wh1 = a.enemies.find((e) => e.type === "Heart Warden").hp;
  check(wh0 - wh1 === 3 && a.mp === Math.min(10, mp0 + 2), "a hit during RECOVER ignores the armor and staggers: 2 + 1 = 3 dmg (CRIT)", `warden ${wh0}->${wh1}`);
  await flush();
  await key(".");
  a = await st();
  check(/raises its fists/.test(logText(a)), "adjacent and ready again: the Warden marks the knight");
  await flush();
  await key(away);
  await key(away);
  a = await st();
  check(a.hp === h1 && /slams the marked tiles/.test(logText(a)), "leaving the 3x3 within the 2 given actions: the slam misses (D2)", `hp ${h1}->${a.hp}`);
  for (let i = 0; i < 3; i++) await key(".");
  // Armor strip by Rust (with Longsword so the difference shows); god mode so the slams do no damage.
  await dbg("godMode", true);
  await dbg("give", "Longsword");
  await key(toward); await key(toward);
  a = await st();
  const pre = a.enemies.find((e) => e.type === "Heart Warden").hp;
  await key(toward); // bump during windup: armor 2
  a = await st();
  const post = a.enemies.find((e) => e.type === "Heart Warden").hp;
  check(pre - post === 1, "Longsword (3) against the Warden's armor 2 outside RECOVER deals 1", `${pre}->${post}`);
  const rs = await dbg("give", "Rust");
  a = await useSlot(rs, "e");
  await key(".");
  a = await st();
  const pre2 = a.enemies.find((e) => e.type === "Heart Warden").hp;
  await key(toward);
  a = await st();
  const post2 = a.enemies.find((e) => e.type === "Heart Warden").hp;
  check(pre2 - post2 === 2, "after Rust is read in sight of it, the Warden has armor 0: rusted Longsword (2) deals 2 (design 8.1 niche)", `${pre2}->${post2}`);
  await key(away); await key(away);
  for (let i = 0; i < 4; i++) await key(".");
  await dbg("godMode", false);
  await dbg("setMp", 10);
  // Shadow Step bypass into the alcove, walk to the altar, relight.
  s = await st();
  const hB = s.hp;
  check(s.player.x === A[2].x && s.player.y === A[2].y, "back at 3 tiles in front of the threshold", `${s.player.x},${s.player.y}`);
  await key("2");
  for (let i = 0; i < 9; i++) await key("y");
  const cx = Math.max(0, s.player.x - 4), cy = Math.max(0, s.player.y - 4);
  let ox = ar.L.x - cx, oy = ar.L.y - cy;
  while (ox > 0 && oy > 0) { await key("n"); ox--; oy--; }
  while (ox-- > 0) await key("l");
  while (oy-- > 0) await key("j");
  await shot("r24-shadow-step-into-alcove");
  await key("Enter");
  await sleep(250);
  a = await st();
  check(a.player.x === ar.L.x && a.player.y === ar.L.y, "Shadow Step from 3 tiles out lands on the first alcove tile (4 away, past the Warden)", `${a.player.x},${a.player.y}`);
  await key(toward);
  await key(toward);
  a = await st();
  check(a.player.x === a.exit.x && a.player.y === a.exit.y && a.hp === hB && a.log.includes("Enter to relight the Heartflame."),
    "two steps reach the altar before the slam lands; no damage taken (bypass, D2)", `hp ${hB}->${a.hp}; ${logText(a)}`);
  await key("Enter");
  a = await st();
  check(a.screen === "victory" && /Heartflame roars back to life/.test(logText(a)), "Enter on the altar relights the Heartflame: victory (AC-12)", "screen=" + a.screen);
  await sleep(350);
  await shot("r25-victory");
  const mt = await meta();
  check(mt && mt.wins === 1 && mt.deepestFloor === 5 && Number.isInteger(mt.bestTurns) && mt.achievements.includes("First Light") && mt.achievements.includes("Shadow Pilgrim"),
    "the win is stored: wins 1, deepest 5, best turns, First Light and Shadow Pilgrim", JSON.stringify(mt));
  await key("m");
  const mm = await meta();
  await key("m");
  const mm2 = await meta();
  check(mm.muted === true && mm2.muted === false, "M on the victory screen toggles sound");
  const t0 = Date.now();
  await key("r");
  a = await st();
  const dt = Date.now() - t0;
  check(a.screen === "playing" && a.floor === 1 && a.hp === 10 && a.turn === 0 && a.seed !== wardenSeed.seed && dt < 1000,
    "R on the victory screen starts Floor 1 of a new seed with full HP", `${dt} ms`);
  note("R restart time from victory", dt + " ms");
});

// ======================= 12. Death, summary, R =======================
await section("death", async () => {
  s = await st();
  const p = s.player;
  let placed = false;
  for (const [dx, dy] of CARD) if (!placed && isOpen(s, p.x + dx, p.y + dy)) placed = await dbg("place", "Grave Rat", p.x + dx, p.y + dy);
  await dbg("setHp", 2);
  await key(".");
  await key(".");
  const d = await st();
  check(d.screen === "dead" && d.hp === 0, "two rat bites from 2 HP: the run ends (G2)", "screen=" + d.screen);
  await sleep(350);
  await shot("r26-death-summary");
  await key("?");
  await shot("r27-help-on-death");
  await key("x");
  const h = await st();
  check(h.screen === "dead", "'?' opens help over the summary and any key closes it");
  const t0 = Date.now();
  await key("r");
  const a = await st();
  const dt = Date.now() - t0;
  check(a.screen === "playing" && a.floor === 1 && a.hp === 10 && a.maxHp === 10 && a.turn === 0 && a.seed !== d.seed && dt < 1000,
    "R on the death screen starts Floor 1 of a new seed with full HP in under 1 s (AC-13, D3)", `${d.seed} -> ${a.seed}, ${dt} ms`);
  note("R restart time from death", dt + " ms (design target < 100 ms)");
  await shot("r28-after-r");
});

// ======================= 13. In-run M, help, Shift+R =======================
await section("in-run keys", async () => {
  await key(".");
  await key("m");
  let a = await st();
  const m1 = await meta();
  await key("m");
  const b = await st();
  const m2 = await meta();
  check(last(a) === "Sound muted." && m1.muted === true && last(b) === "Sound on." && m2.muted === false, "M during play mutes and unmutes (logged, stored)", last(a) + " / " + last(b));
  const pos = b.player;
  await key("?");
  await shot("r29-help-in-play");
  await key("ArrowRight");
  a = await st();
  check(a.turn === b.turn && a.player.x === pos.x && a.player.y === pos.y, "help in play: the key that closes it does not act");
  const runs0 = (await meta()).runs;
  await key("1");
  const tgt = await st();
  const t0 = Date.now();
  await key("Shift+R");
  a = await st();
  const dt = Date.now() - t0;
  const runs1 = (await meta()).runs;
  check(tgt.screen === "targeting" && a.screen === "playing" && a.turn === 0 && a.floor === 1 && a.seed !== b.seed && runs1 === runs0 + 1,
    "Shift+R (even while targeting) abandons the run, records it and starts a new seed", `${dt} ms, runs ${runs0}->${runs1}`);
});

// ======================= 14. Reload: records persist (AC-14) =======================
await section("reload", async () => {
  const before = await meta();
  await page.reload();
  await installQa();
  const after = await meta();
  check(JSON.stringify(before) === JSON.stringify(after) && after.runs >= 3 && after.wins >= 1,
    "after a page reload the localStorage records are unchanged (AC-14)", JSON.stringify(after));
  s = await st();
  await shot("r30-title-records-after-reload");
  check(s.screen === "title", "reload returns to the title screen (no run is saved, G2)");
});

// ======================= 15. ?seed= and typed seed (m1 note 1) =======================
await section("url seed", async () => {
  await page.goto(gameUrl + "?seed=abc123");
  await installQa();
  s = await st();
  check(s.screen === "title" && s.seed === "ABC123", "?seed=abc123 shows ABC123 on the title (m1 note 1)", "seed=" + s.seed);
  await key("Enter");
  s = await st();
  await shot("r31-url-seed-hud");
  const urlFloors = [s.map.tiles.join("\n")];
  for (let f = 2; f <= 5; f++) { await dbg("gotoFloor", f); urlFloors.push((await st()).map.tiles.join("\n")); }
  await page.goto(gameUrl);
  await installQa();
  for (const ch of "abc123") await key(ch);
  await key("Enter");
  s = await st();
  const typed = [s.map.tiles.join("\n")];
  for (let f = 2; f <= 5; f++) { await dbg("gotoFloor", f); typed.push((await st()).map.tiles.join("\n")); }
  check(s.seed === "ABC123" && typed.every((t, i) => t === urlFloors[i]), "typed abc123 and ?seed=abc123 give the same seed and the same 5 floors (G5)");
  await newRun("ABC124");
  check((await st()).map.tiles.join("\n") !== typed[0], "a different seed gives a different Floor 1 (G1)");
});

// ======================= 16. Fog of war luminance (m1 note 3) =======================
await section("fog", async () => {
  await newRun(Q.seed);
  await dbg("godMode", true);
  s = await st();
  const startTile = { ...s.player };
  visited.length = 0;
  const route = pathTo(s, s.exit);
  const goal = { x: s.player.x, y: s.player.y };
  for (const [dx, dy] of route.slice(0, 16)) { goal.x += dx; goal.y += dy; }
  await walkTo(goal);
  s = await st();
  await sleep(80);
  const pl = s.player;
  let vis = null;
  for (const [dx, dy] of DIRS) {
    const x = pl.x + dx, y = pl.y + dy;
    if (isOpen(s, x, y) && !enemyAt(s, x, y) && !s.items.some((it) => it.x === x && it.y === y)) { vis = { x, y }; break; }
  }
  let unseen = null;
  for (let y = 1; y < s.map.rows - 1 && !unseen; y++) for (let x = 1; x < s.map.cols - 1 && !unseen; x++) {
    if (isOpen(s, x, y) && visited.every((v) => Math.hypot(v.x - x, v.y - y) > 9) && Math.hypot(startTile.x - x, startTile.y - y) > 9) unseen = { x, y };
  }
  if (vis && unseen && cheb(startTile, pl) > 8) {
    const lv = await tileLum(vis.x, vis.y), lr = await tileLum(startTile.x, startTile.y), lu = await tileLum(unseen.x, unseen.y);
    note("fog luminance", `visible floor ${lv}, remembered floor ${lr}, never-seen floor ${lu} (M1: 30.1 / 11.5 / 9.8)`);
    check(lu < 11 && lr < lv * 0.6, "never-seen tiles are black and remembered tiles are dimmed (AC-06)", `${lv} / ${lr} / ${lu}`);
    check(lr - lu >= 3, "remembered floor is clearly distinguishable from never-seen black (m1 note 3)", `remembered ${lr} vs never-seen ${lu}`);
  } else note("fog luminance", "could not pick sample tiles");
  await shot("r32-fog");
  await dbg("godMode", false);
});

// ======================= 17. Rune Traps: count and honest colours =======================
await section("rune traps", async () => {
  const counts = [];
  let chosen = null;
  const plan = [[0, 3], [1, 3], [2, 4], [3, 4], [4, 5], [5, 5], [6, 4], [7, 3]];
  for (let i = 8; i < 40; i++) plan.push([i, 3]);
  for (const [i, f] of plan) {
    if (i >= 8 && chosen) break;
    await newRun("QAT" + i);
    if (f > 1) await dbg("gotoFloor", f);
    const sl = await dbg("give", "Clairvoyance");
    await useSlot(sl, "e");
    await sleep(80);
    s = await st();
    const found = await scanTraps();
    const want = LEVELS.floors[f - 1].hazardTable.find((h) => h.type === "Rune Trap");
    counts.push(`QAT${i} F${f}: ${found.length}/${want ? want.count : 0}`);
    if (!chosen && f !== 5) {
      for (const t of found) {
        const adj = DIRS.map(([dx, dy]) => ({ x: t.x + dx, y: t.y + dy, dx: -dx, dy: -dy }))
          .find((n) => isOpen(s, n.x, n.y) && canStep(s, n.x, n.y, n.dx, n.dy) && !found.some((o) => o.x === n.x && o.y === n.y));
        if (!adj) continue;
        // no enemy within 9 tiles of the route from the start to the trap (so none wakes and follows)
        const gap = await page.evaluate((goal) => {
          const s = window.GAME_TEST.state(), Q = window.__qa, m = s.map;
          const r = Q.bfs(m, s.player, Q.D8);
          const gi = goal.y * m.cols + goal.x;
          if (r.dist[gi] < 0) return -1;
          const route = [];
          for (let c = gi; c >= 0; c = r.prev[c]) route.push({ x: c % m.cols, y: Math.floor(c / m.cols) });
          return Math.min(99, ...s.enemies.map((e) => Math.min(...route.map((t) => Q.cheb(t, e)))));
        }, { x: adj.x, y: adj.y });
        if (gap >= 8) { chosen = { seed: "QAT" + i, f, t, adj, gap }; break; }
      }
    }
  }
  const okCounts = counts.every((c) => { const [, a, b] = c.match(/(\d+)\/(\d+)$/); return a === b; }) && counts.length >= 8;
  // Floor 5: traps on the 4 approach tiles or inside the alcove (levels.md core arena: keep them free of traps).
  // QA-01: Rune Traps on the 14 protected tiles of Floor 5, 200 seeds, read from the canvas after Clairvoyance.
  let f5 = 0, onApproach = 0, three = 0;
  const ex5 = [], miss = [];
  for (let i = 0; i < 200; i++) {
    await newRun("QAF" + i);
    await dbg("gotoFloor", 5);
    const sl = await dbg("give", "Clairvoyance");
    await useSlot(sl, "e");
    await sleep(60);
    const found = await scanTraps();
    const ar = await page.evaluate(() => window.__qa.arena(window.GAME_TEST.state()));
    f5++;
    if (found.length === 3) three++; else if (miss.length < 4) miss.push("QAF" + i + " " + found.length);
    const bad = found.filter((t) => ar.A.some((a) => a.x === t.x && a.y === t.y) || ar.alcove.some((a) => a.x === t.x && a.y === t.y) ||
      (t.x === ar.w.x && t.y === ar.w.y));
    if (bad.length) { onApproach++; if (ex5.length < 3) ex5.push("QAF" + i + " " + JSON.stringify(bad)); }
  }
  check(f5 === 200 && onApproach === 0, "QA-01: 200 Floor 5s: no Rune Trap on the 14 protected tiles (alcove, threshold, approach), read from the canvas",
    `${onApproach} of ${f5} floors ${ex5.join(" ")}; scans that saw all 3 traps: ${three}/${f5} ${miss.join(" ")}`);
  check(okCounts, "Rune Trap count per floor matches hazardTable (F3 2, F4 4, F5 3), read from the canvas after Clairvoyance", counts.join("; "));
  if (!check(!!chosen, "staging: found a trap with no enemy within 9 tiles of the route to it", chosen ? `${chosen.seed} F${chosen.f} trap ${chosen.t.x},${chosen.t.y}` : "")) return;
  await newRun(chosen.seed);
  await dbg("gotoFloor", chosen.f);
  await dbg("godMode", true);
  const reached = await walkTo(chosen.adj);
  await dbg("godMode", false);
  if (!check(reached, "walked next to a Rune Trap with real keys")) return;
  const cyc = [];
  for (let i = 0; i < 3; i++) { await sleep(40); cyc.push(await trapColor(chosen.t.x, chosen.t.y)); await key("."); }
  const rot = ["dormant,charging,active", "charging,active,dormant", "active,dormant,charging"];
  check(rot.includes(cyc.join(",")), "the trap glows dormant -> charging -> active on a 3-turn cycle", cyc.join(","));
  await shot("r33-rune-trap");
  const rows = [];
  let honest = true, sawActive = false;
  for (let i = 0; i < 6; i++) {
    await sleep(40);
    const col = await trapColor(chosen.t.x, chosen.t.y);
    const b = await st();
    await key(keyFor(chosen.adj.dx, chosen.adj.dy));
    const a = await st();
    const lost = b.hp - a.hp;
    rows.push(`${col}:${lost}`);
    if (lost && col !== "active") note("trap step detail", `${col} lost ${lost} at ${a.player.x},${a.player.y}; ${logText(a)}`);
    if (col === "active") sawActive = true;
    if ((col === "active" ? 2 : 0) !== lost || a.player.x !== chosen.t.x) honest = false;
    await key(keyFor(-chosen.adj.dx, -chosen.adj.dy));
  }
  check(honest && sawActive, "stepping on the trap: 2 dmg exactly when it showed red beforehand, 0 when purple or orange (honest telegraph, D2)", rows.join(" "));
});

// ======================= 18. Generation sweep (200 seeds x 5 floors) =======================
await section("generation sweep", async () => {
  const sw = await page.evaluate((L) => {
    const T = window.GAME_TEST, Q = window.__qa;
    const cost = L.enemyCosts || { "Grave Rat": 1, "Warded Wisp": 2, "Mana Leech": 2, "Gargoyle Sentry": 3, "Heart Warden": 6 };
    const c = { floors: 0, unreachable: 0, near6: 0, budget: 0, types: 0, kit: 0, oil: 0, unknown: 0, startRoomEnemy: 0,
      startRoomItem: 0, f1HealFar: 0, sentryBad: 0, sentries: 0, alcoveBad: 0, alcoveEnemy: 0, alcoveItem: 0, approachEnemy: 0,
      approachItem: 0, landingBlocked: 0, nondet: 0, minCheb: 99, minWalk: 99, walkUnder6: 0, cheb6: 0, f1Heal12: 0,
      thresholdOther: 0, reservedEnemy: 0, reservedItem: 0, f5: 0 };
    const ex = { alcoveEnemy: [], startRoomItem: [], startRoomEnemy: [], sentryBad: [], walkUnder6: [], cheb6: [], reserved: [] };
    for (let i = 0; i < 200; i++) {
      const seed = "SW" + (i * 7919 + 13).toString(36).toUpperCase();
      T.newRun(seed);
      for (let f = 1; f <= 5; f++) {
        if (f > 1) T.debug.gotoFloor(f);
        const s = T.state(), m = s.map, p = s.player, fl = L.floors[f - 1];
        c.floors++;
        const d4 = Q.bfs(m, p, Q.D4).dist, d8 = Q.bfs(m, p, Q.D8).dist;
        if (d4[s.exit.y * m.cols + s.exit.x] < 0 || s.items.some((it) => d4[it.y * m.cols + it.x] < 0)) c.unreachable++;
        const types = new Set(fl.enemyTable.map((e) => e.type));
        let sum = 0;
        for (const e of s.enemies) {
          sum += cost[e.type];
          if (Math.abs(e.x - p.x) + Math.abs(e.y - p.y) < 6) c.near6++;
          if (Q.cheb(e, p) < 6) { c.cheb6++; if (ex.cheb6.length < 3) ex.cheb6.push(seed + " F" + f + " " + e.type + " offset " + (e.x - p.x) + "," + (e.y - p.y)); }
          c.minCheb = Math.min(c.minCheb, Q.cheb(e, p));
          const wd = d8[e.y * m.cols + e.x];
          if (wd >= 0) { c.minWalk = Math.min(c.minWalk, wd); if (wd < 6) { c.walkUnder6++; if (ex.walkUnder6.length < 3) ex.walkUnder6.push(seed + " F" + f + " " + e.type + " walk " + wd + " offset " + (e.x - p.x) + "," + (e.y - p.y)); } }
          if (!types.has(e.type) && !(f === 5 && e.type === "Heart Warden")) c.types++;
        }
        if (sum !== fl.enemyBudget) c.budget++;
        const cat = (k) => s.items.filter((it) => it.category === k).length;
        if (cat("oil") !== fl.resourcePickups) c.oil++;
        const unk = cat("potion") + cat("scroll") - (f === 1 ? 1 : 0);
        if (unk < fl.itemCount.min || unk > fl.itemCount.max) c.unknown++;
        const kit = f === 2 || f === 3 ? 1 : 0;
        if (cat("tome") !== kit || cat("weapon") !== kit) c.kit++;
        const room = Q.roomRect(m, p.x, p.y);
        if (s.enemies.some((e) => Q.inRect(room, e))) { c.startRoomEnemy++; ex.startRoomEnemy.push(seed + " F" + f + " room " + JSON.stringify(room) + " start " + p.x + "," + p.y + " " + JSON.stringify(s.enemies.filter((e) => Q.inRect(room, e)))); }
        if (s.items.some((it) => Q.inRect(room, it))) { c.startRoomItem++; if (ex.startRoomItem.length < 3) ex.startRoomItem.push(seed + " F" + f); }
        if (f === 1 && !s.items.some((it) => it.category === "potion" && d4[it.y * m.cols + it.x] <= 12 && !Q.inRect(room, it))) c.f1HealFar++;
        // QA-03 (levels.md:47 round 2): a potion within 12 walking steps of the start, the start room allowed
        if (f === 1 && !s.items.some((it) => it.category === "potion" && d8[it.y * m.cols + it.x] >= 0 && d8[it.y * m.cols + it.x] <= 12)) c.f1Heal12++;
        const ar = f === 5 ? Q.arena(s) : null;
        for (const e of s.enemies.filter((e) => e.type === "Gargoyle Sentry")) {
          c.sentries++;
          const far = Math.abs(e.x - p.x) + Math.abs(e.y - p.y) >= 8 && (!ar || Math.abs(e.x - ar.w.x) + Math.abs(e.y - ar.w.y) >= 8);
          if (!Q.inRoom3(m, e.x, e.y) || !far) { c.sentryBad++; if (ex.sentryBad.length < 4) ex.sentryBad.push(seed + " F" + f + " " + e.x + "," + e.y + " room3 " + Q.inRoom3(m, e.x, e.y) + " far " + far); }
        }
        if (f === 5) {
          if (!ar || ar.alcove.length !== 9 || Math.abs(ar.w.x - s.exit.x) + Math.abs(ar.w.y - s.exit.y) !== 3 || !ar.A.every((t) => Q.open(m, t.x, t.y))) c.alcoveBad++;
          else {
            const inAlc = (o) => ar.alcove.some((t) => t.x === o.x && t.y === o.y);
            const onApp = (o) => ar.A.some((t) => t.x === o.x && t.y === o.y);
            const others = s.enemies.filter((e) => e.type !== "Heart Warden");
            if (others.some(inAlc)) { c.alcoveEnemy++; if (ex.alcoveEnemy.length < 3) ex.alcoveEnemy.push(seed + " " + others.filter(inAlc).map((e) => e.type).join("+")); }
            if (others.some((e) => e.x === ar.L.x && e.y === ar.L.y)) c.landingBlocked++;
            if (s.items.some(inAlc)) c.alcoveItem++;
            if (others.some(onApp)) c.approachEnemy++;
            if (s.items.some(onApp)) c.approachItem++;
            // QA-01: the 14 protected tiles = 9 alcove + threshold (Warden only) + 4 approach
            c.f5++;
            const onThr = (o) => o.x === ar.w.x && o.y === ar.w.y;
            const prot = (o) => inAlc(o) || onApp(o) || onThr(o);
            if (others.some(onThr) || s.items.some(onThr)) c.thresholdOther++;
            if (others.some(prot)) { c.reservedEnemy++; if (ex.reserved.length < 3) ex.reserved.push(seed + " " + JSON.stringify(others.filter(prot))); }
            if (s.items.some(prot)) { c.reservedItem++; if (ex.reserved.length < 3) ex.reserved.push(seed + " " + JSON.stringify(s.items.filter(prot))); }
          }
        }
        if (i < 40) {
          const snap = JSON.stringify([m.tiles, s.enemies, s.items, s.exit, s.player]);
          T.newRun(seed);
          if (f > 1) T.debug.gotoFloor(f);
          const s2 = T.state();
          if (JSON.stringify([s2.map.tiles, s2.enemies, s2.items, s2.exit, s2.player]) !== snap) c.nondet++;
        }
      }
    }
    return { c, ex };
  }, LEVELS);
  const c = sw.c;
  note("generation sweep counters", JSON.stringify(c));
  note("generation sweep examples", JSON.stringify(sw.ex));
  check(c.unreachable === 0 && c.near6 === 0, `${c.floors} floors: exit and every item reachable, no enemy within 6 (Manhattan, the gate's ruler) of the start (AC-04)`, `unreachable ${c.unreachable}, near ${c.near6}`);
  check(c.cheb6 === 0 && c.minCheb >= 6, `QA-04: ${c.floors} floors: every enemy starts at Chebyshev distance >= 6 from the knight (design 9.2 round 2)`,
    `under 6: ${c.cheb6}, min Chebyshev ${c.minCheb} ${JSON.stringify(sw.ex.cheb6)}`);
  check(c.walkUnder6 === 0 && c.minWalk >= 6, `QA-04: ${c.floors} floors: every reachable enemy is at least 6 moves (8-direction walk) from the start`,
    `under 6 moves: ${c.walkUnder6}, min walk ${c.minWalk}`);
  check(c.nondet === 0, "same seed regenerates identical floors, enemies and items (200 floor pairs, G5)", "mismatches " + c.nondet);
  check(c.budget === 0 && c.types === 0, "enemy points equal enemyBudget (4/6/9/12/14) and types come from each floor's enemyTable", `budget ${c.budget}, types ${c.types}`);
  check(c.oil === 0 && c.unknown === 0 && c.kit === 0, "Oil Flasks = resourcePickups, unknown items within itemCount, tome + weapon on F2 and F3 only", `oil ${c.oil}, unknown ${c.unknown}, kit ${c.kit}`);
  check(c.sentryBad === 0, "every Gargoyle Sentry stands in a room (open 3x3), 8+ (Manhattan) from the start and the threshold", `sentryBad ${c.sentryBad} of ${c.sentries}`);
  note("enemies inside the start-room rectangle (approximate: the rectangle can swallow a corridor that runs along a room edge)", `${c.startRoomEnemy} of ${c.floors} floors`);
  note("round-1 rule (now withdrawn by levels.md:47): Floor 1 floors with no potion outside the start room within 12 steps", `${c.f1HealFar} of 200`);
  check(c.f1Heal12 === 0, "QA-03: every Floor 1 has a potion within 12 walking steps of the start, start room allowed (design 9.2, levels.md:47 round 2)", "missing " + c.f1Heal12 + " of 200");
  check(c.alcoveBad === 0, "F5: 3x3 alcove, Warden on the threshold 3 from the altar, 4-tile approach (200 floors)", "bad " + c.alcoveBad);
  check(c.alcoveEnemy === 0 && c.approachEnemy === 0, "F5: no other enemy inside the alcove or on the 4 approach tiles (design 7.2 / levels.md core arena)",
    `alcove ${c.alcoveEnemy}/200 (landing tile blocked ${c.landingBlocked}), approach ${c.approachEnemy}/200`);
  check(c.f5 === 200 && c.reservedEnemy === 0 && c.reservedItem === 0 && c.thresholdOther === 0 && c.alcoveItem === 0 && c.approachItem === 0,
    "QA-01: 200 Floor 5s: no enemy (other than the Warden) and no item on the 14 protected tiles (9 alcove, threshold, 4 approach)",
    `floors ${c.f5}; enemies ${c.reservedEnemy}, items ${c.reservedItem}, threshold ${c.thresholdOther}, landing blocked ${c.landingBlocked} ${JSON.stringify(sw.ex.reserved)}`);
  note("start-room pickups (allowed since levels.md:47 round 2)", `${c.startRoomItem}/${c.floors} floors`);
  note("closest enemy at floor start", `min Chebyshev ${c.minCheb}, min 8-dir walk ${c.minWalk}, enemies under 6 walking steps: ${c.walkUnder6}`);
});

// Round-2 regression: the stricter spawn rule and the reserved tiles must never exhaust the generator.
await section("generation robustness", async () => {
  const r = await page.evaluate(() => {
    const T = window.GAME_TEST, Q = window.__qa;
    const c = { floors: 0, errors: 0, maxMs: 0, cheb6: 0, prot: 0, f5: 0 };
    const errs = [];
    for (let i = 0; i < 2000; i++) {
      const seed = "RB" + (i * 104729 + 7).toString(36).toUpperCase();
      for (let f = 1; f <= 5; f++) {
        const t0 = performance.now();
        try {
          if (f === 1) T.newRun(seed); else T.debug.gotoFloor(f);
        } catch (e) { c.errors++; if (errs.length < 3) errs.push(seed + " F" + f + " " + String(e && e.message)); break; }
        c.maxMs = Math.max(c.maxMs, performance.now() - t0);
        c.floors++;
        const s = T.state();
        if (s.enemies.some((e) => e.type !== "Heart Warden" && Q.cheb(e, s.player) < 6)) c.cheb6++;
        if (f === 5) {
          c.f5++;
          const ar = Q.arena(s);
          const prot = (o) => ar.alcove.some((t) => t.x === o.x && t.y === o.y) || ar.A.some((t) => t.x === o.x && t.y === o.y) || (o.x === ar.w.x && o.y === ar.w.y);
          if (s.enemies.some((e) => e.type !== "Heart Warden" && prot(e)) || s.items.some(prot)) c.prot++;
        }
      }
    }
    c.maxMs = Math.round(c.maxMs);
    return { c, errs };
  });
  const c = r.c;
  check(c.errors === 0 && c.floors === 10000, "2000 more seeds x 5 floors generate without an error (stricter spawn rule + reserved tiles)",
    `floors ${c.floors}, errors ${c.errors} ${r.errs.join(" | ")}; slowest floor ${c.maxMs} ms`);
  check(c.cheb6 === 0 && c.prot === 0 && c.f5 === 2000, "the same 10000 floors: no enemy under Chebyshev 6 (QA-04), no enemy or item on the Floor 5 protected tiles (QA-01)",
    `under 6: ${c.cheb6}; protected-tile hits ${c.prot} of ${c.f5} Floor 5s`);
});

// QA-01 re-test: the Shadow Step bypass with real keys on the seeds that failed in round 1.
async function bypass(seed, tag) {
  await newRun(seed);
  await dbg("gotoFloor", 5);
  s = await st();
  const ar = await page.evaluate(() => window.__qa.arena(window.GAME_TEST.state()));
  const prot = (o) => ar.alcove.some((t) => t.x === o.x && t.y === o.y) || ar.A.some((t) => t.x === o.x && t.y === o.y);
  const inside = s.enemies.filter((e) => e.type !== "Heart Warden" && prot(e));
  note(seed + " F5 at spawn", `Warden ${ar.w.x},${ar.w.y}; altar ${s.exit.x},${s.exit.y}; enemies on protected tiles: ${JSON.stringify(inside)}`);
  await dbg("godMode", true);
  const ok = await walkTo(ar.A[2]);
  for (let i = 0; i < 5; i++) await key(".");
  await dbg("godMode", false);
  await dbg("setMp", 10);
  const b = await st();
  const onLanding = enemyAt(b, ar.L.x, ar.L.y);
  await key("2");
  for (let i = 0; i < 9; i++) await key("y");
  const cx = Math.max(0, b.player.x - 4), cy = Math.max(0, b.player.y - 4);
  let ox = ar.L.x - cx, oy = ar.L.y - cy;
  while (ox > 0 && oy > 0) { await key("n"); ox--; oy--; }
  while (ox-- > 0) await key("l");
  while (oy-- > 0) await key("j");
  if (tag) await shot("r34-" + tag + "-aim");
  await key("Enter");
  await sleep(250);
  const a = await st();
  if (tag) await shot("r34b-" + tag + "-landing");
  const tk = keyFor(-ar.o.x, -ar.o.y);
  await key(tk);
  await key(tk);
  const c2 = await st();
  if (tag) await shot("r34c-" + tag + "-on-altar");
  await key("Enter");
  const v = await st();
  if (tag) await shot("r34d-" + tag + "-victory");
  note(seed + " bypass", `HP ${b.hp} -> ${a.hp} (landing) -> ${c2.hp} (on the altar); MP ${b.mp} -> ${c2.mp}; on altar ${c2.player.x === c2.exit.x && c2.player.y === c2.exit.y}; after Enter ${v.screen}; log: ${logText(c2)}`);
  check(ok && !onLanding && !inside.length && a.player.x === ar.L.x && a.player.y === ar.L.y && c2.hp === b.hp && c2.mp === b.mp - 4 && v.screen === "victory",
    `QA-01: ${seed} (failed in round 1): real-keys Shadow Step bypass lands in the empty alcove, walks 2 tiles with no damage and Enter wins (design 7.2, D2)`,
    `walk ${ok}; protected-tile enemies ${inside.length}; HP ${b.hp} -> ${c2.hp}; MP ${b.mp} -> ${c2.mp}; ${v.screen}`);
}
await section("alcove repro", async () => {
  await bypass("SW10O7", "sw10o7");
  await bypass("SW1P43", "");
  await bypass("SW2VVW", "");
  await newRun("SWD");
  await sleep(80);
  const sd = await st();
  note("SWD Floor 1 start", `player ${sd.player.x},${sd.player.y}; items within 3 tiles: ${JSON.stringify(sd.items.filter((it) => cheb(it, sd.player) <= 3))}`);
});


// ======================= 19. Controls list, errors, network =======================
await section("controls list", async () => {
  const ctl = await page.evaluate(() => window.GAME_TEST.controls.map((c) => c.key));
  const need = ["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "w", "a", "s", "d", "h", "j", "k", "l", "y", "u", "b", "n", " ", ".",
    "1", "2", "3", "4", "Enter", "Escape", "i", "e", "t", "g", ">", "?", "m", "r", "R"];
  const miss = need.filter((k) => !ctl.includes(k));
  check(!miss.length, "GAME_TEST.controls lists every key of the brief's controls table", miss.length ? "missing " + miss.join(" ") : ctl.length + " entries");
});
check(consoleErrors.length === 0, "zero console errors during the session", consoleErrors.slice(0, 3).join(" | "));
check(pageErrors.length === 0, "zero page errors during the session", pageErrors.slice(0, 3).join(" | "));
check(network.length === 0, "zero network requests during the session", network.slice(0, 3).join(" | "));

const failed = results.filter((r) => !r.pass).length;
fs.writeFileSync(path.join(here, "play-report.json"), JSON.stringify({
  game: "output/game/index.html", date: new Date().toISOString(), verdict: failed ? "FAIL" : "PASS",
  results, info, screenshots: shots, consoleErrors, pageErrors, network
}, null, 2), "ascii");
await browser.close();
console.log("Screenshots: " + shots.join(", "));
console.log(failed ? `PLAY FAIL (${failed} of ${results.length} checks failed)` : `PLAY PASS (${results.length} checks)`);
process.exit(failed ? 1 : 0);
