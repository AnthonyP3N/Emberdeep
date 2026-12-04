#!/usr/bin/env node
// Headless playtest for the studio's roguelike. Plays the real game in Chromium.
//
// Setup once (from the repo folder):   npm install   then   npx playwright install chromium
// Run:                                 npm run playtest
//                                      node scripts/playtest.mjs --out reviews/playtest/round-2
//                                      node scripts/playtest.mjs --game baseline/run/index.html --out reviews/playtest/baseline
//                                      node scripts/playtest.mjs --skip throw,spells   (M1 gate: no items or spells yet)
//
// Needs the window.GAME_TEST hook described in docs/test-hook.md.
// Writes screenshots and report.json to the --out folder and prints one line per
// check, then "PLAYTEST PASS" or "PLAYTEST FAIL". Exit code 0 only on PASS.

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const arg = (name, def) => {
  const i = process.argv.indexOf(name);
  return i > -1 && process.argv[i + 1] ? process.argv[i + 1] : def;
};
const gamePath = path.resolve(root, arg("--game", "output/game/index.html"));
const outDir = path.resolve(root, arg("--out", "reviews/playtest/latest"));
const headed = process.argv.includes("--headed");
// --skip throw,spells   skips those sections (use only for the M1 gate, before items and spells exist)
const skip = new Set(arg("--skip", "").split(",").filter(Boolean));

let chromium;
try {
  ({ chromium } = await import("playwright"));
} catch {
  console.log("PLAYTEST BLOCKED  -- Playwright is not installed. Run: npm install  then  npx playwright install chromium");
  process.exit(2);
}
if (!fs.existsSync(gamePath)) {
  console.log(`PLAYTEST BLOCKED  -- game not found: ${gamePath}`);
  process.exit(2);
}
fs.mkdirSync(outDir, { recursive: true });

const results = [];
const check = (pass, name, detail = "") => { results.push({ pass: !!pass, name, detail }); return !!pass; };
const consoleErrors = [];
const pageErrors = [];
const network = [];

let browser;
try {
  browser = await chromium.launch({ headless: !headed });
} catch (e) {
  console.log(`PLAYTEST BLOCKED  -- Chromium did not launch (${e.message.split("\n")[0]}). Run: npx playwright install chromium`);
  process.exit(2);
}
const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
page.on("console", (m) => { if (m.type() === "error") consoleErrors.push(m.text()); });
page.on("pageerror", (e) => pageErrors.push(String(e && e.message || e)));
page.on("request", (r) => { const u = r.url(); if (!/^(file|data|blob|about):/i.test(u)) network.push(u); });

const shot = async (name) => { try { await page.screenshot({ path: path.join(outDir, name + ".png") }); } catch {} };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function finish(code) {
  let failed = 0;
  for (const r of results) {
    if (!r.pass) failed++;
    console.log(`${r.pass ? "PASS" : "FAIL"}  ${r.name}${r.detail ? "  -- " + r.detail : ""}`);
  }
  const verdict = code === 2 ? "BLOCKED" : failed ? "FAIL" : "PASS";
  fs.writeFileSync(path.join(outDir, "report.json"), JSON.stringify({
    game: path.relative(root, gamePath), date: new Date().toISOString(), verdict, results,
    consoleErrors: consoleErrors.slice(0, 50), pageErrors: pageErrors.slice(0, 50), network: network.slice(0, 50)
  }, null, 2));
  console.log(`Screenshots and report.json: ${path.relative(root, outDir)}`);
  console.log(verdict === "PASS" ? `PLAYTEST PASS (${results.length} checks)` :
    verdict === "BLOCKED" ? "PLAYTEST BLOCKED" : `PLAYTEST FAIL (${failed} of ${results.length} checks failed)`);
  await browser.close();
  process.exit(code === 2 ? 2 : failed ? 1 : 0);
}

// ---------- load ----------
await page.goto(pathToFileURL(gamePath).href);
await sleep(500);
await shot("00-title");
const hasHook = await page.waitForFunction(() => !!window.GAME_TEST, null, { timeout: 5000 }).then(() => true, () => false);
if (!check(hasHook, "window.GAME_TEST exists", hasHook ? "" : "see docs/test-hook.md; nothing else can be tested")) {
  check(pageErrors.length === 0, "no page errors on load", pageErrors.slice(0, 3).join(" | "));
  await finish(1);
}
const LEVELS = await page.evaluate(() => window.LEVELS || null);
const hookInfo = await page.evaluate(() => ({
  controls: window.GAME_TEST.controls || [], rules: window.GAME_TEST.rules || {},
  hasDebug: !!window.GAME_TEST.debug
}));
const minSpawn = (LEVELS && LEVELS.fairness && LEVELS.fairness.minSpawnDistanceFromPlayer) || 0;
const bodyText = await page.evaluate(() => document.body.innerText || "");
check(!bodyText.includes("\ufffd"), "no U+FFFD (corrupted text) in the page");

// ---------- helpers that call the hook ----------
const S = () => page.evaluate(() => window.GAME_TEST.state());
async function settle(s) {
  // Let a floor transition finish (by itself or on Enter).
  for (let i = 0; i < 20 && s.screen === "transition"; i++) {
    if (i === 5) await page.evaluate(() => window.GAME_TEST.press("Enter"));
    await sleep(100);
    s = await S();
  }
  return s;
}
const act = async (a) => settle(await page.evaluate((a) => { window.GAME_TEST.act(a); return window.GAME_TEST.state(); }, a));
const newRun = async (seed) => settle(await page.evaluate((s) => { window.GAME_TEST.newRun(s); return window.GAME_TEST.state(); }, seed));
const dbg = (fn, ...args) => page.evaluate(([fn, args]) => window.GAME_TEST.debug[fn](...args), [fn, args]);
const gotoFloor = async (n) => { await dbg("gotoFloor", n); return settle(await S()); };

const walkable = (s, x, y) => y >= 0 && y < s.map.rows && x >= 0 && x < s.map.cols && s.map.tiles[y][x] !== "#";
const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];
function bfs(s, from, to, avoidEnemies = false) {
  const key = (x, y) => y * s.map.cols + x;
  const blocked = new Set(avoidEnemies ? s.enemies.map((e) => key(e.x, e.y)) : []);
  const prev = new Map([[key(from.x, from.y), null]]);
  const q = [[from.x, from.y]];
  while (q.length) {
    const [x, y] = q.shift();
    if (x === to.x && y === to.y) {
      const pathOut = []; let k = key(x, y);
      while (prev.get(k) !== null) { pathOut.unshift([k % s.map.cols, Math.floor(k / s.map.cols)]); k = prev.get(k); }
      return pathOut;
    }
    for (const [dx, dy] of DIRS) {
      const nx = x + dx, ny = y + dy, nk = key(nx, ny);
      if (!walkable(s, nx, ny) || prev.has(nk) || (blocked.has(nk) && !(nx === to.x && ny === to.y))) continue;
      prev.set(nk, key(x, y)); q.push([nx, ny]);
    }
  }
  return null;
}
const mapHash = (s) => s.map.tiles.join("\n") + `|${s.exit.x},${s.exit.y}|` + s.enemies.map((e) => `${e.type}@${e.x},${e.y}`).join(";");
const rectsOverlap = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
const inside = (a, c) => a.x >= 0 && a.y >= 0 && a.x + a.w <= c.w && a.y + a.h <= c.h;

try {
  // ---------- 1. determinism (G1, G5) ----------
  let s = await newRun("SEED1234");
  check(s.screen === "playing" && s.floor === 1, "newRun starts on floor 1", `screen=${s.screen} floor=${s.floor}`);
  check(String(s.seed) === "SEED1234", "seed in state matches newRun seed (alphanumeric)", `seed=${s.seed}`);
  const runA = [], runB = [], runC = [];
  for (let f = 1; f <= 5; f++) { await newRun("SEED1234"); runA.push(mapHash(await gotoFloor(f))); }
  for (let f = 1; f <= 5; f++) { await newRun("SEED1234"); runB.push(mapHash(await gotoFloor(f))); }
  for (let f = 1; f <= 5; f++) { await newRun("OTHER98765"); runC.push(mapHash(await gotoFloor(f))); }
  check(runA.every((h, i) => h === runB[i]), "same seed gives the same 5 floors (G5)");
  check(runA.filter((h, i) => h !== runC[i]).length === 5, "different seed gives different floors (G1)");
  check(new Set(runA).size === 5, "the 5 floors of one run are all different");

  // ---------- 2. fairness across seeds (D2) ----------
  const unreachable = [], tooClose = [];
  for (let seed = 1; seed <= 30; seed++) {
    await newRun("FAIR" + seed * 7919);
    for (let f = 1; f <= 5; f++) {
      s = await gotoFloor(f);
      if (!bfs(s, s.player, s.exit)) unreachable.push(`seed ${seed * 7919} floor ${f}`);
      for (const e of s.enemies) {
        const d = Math.abs(e.x - s.player.x) + Math.abs(e.y - s.player.y);
        if (d < minSpawn) tooClose.push(`seed ${seed * 7919} floor ${f} ${e.type} at distance ${d}`);
      }
      if (f === 5 && s.exit.kind !== "core") unreachable.push(`seed ${seed * 7919} floor 5 exit kind is ${s.exit.kind}`);
    }
  }
  check(unreachable.length === 0, "exit reachable on 150 floors (30 seeds x 5)", unreachable.slice(0, 5).join("; "));
  check(tooClose.length === 0, `no enemy spawns within ${minSpawn} tiles of the player (D2)`, tooClose.slice(0, 5).join("; "));

  // ---------- 3. idle: turn-based and effects settle (G3) ----------
  s = await newRun("IDLE4242");
  const before = mapHash(s) + `|${s.turn}|${s.hp}|${s.mp}|${s.resource}`;
  await sleep(1500);
  s = await S();
  check(mapHash(s) + `|${s.turn}|${s.hp}|${s.mp}|${s.resource}` === before, "nothing changes while the player is idle for 1.5 s (G3)");
  check(s.fx && s.fx.shake === 0 && s.fx.active === 0, "no visual effects running at rest", JSON.stringify(s.fx));

  // ---------- 4. layout ----------
  const L = s.layout || {};
  const haveRects = L.canvas && L.map && L.hud && L.log;
  if (check(haveRects, "state.layout has canvas, map, hud and log rects")) {
    check(!rectsOverlap(L.map, L.log), "message log does not cover the map", `map=${JSON.stringify(L.map)} log=${JSON.stringify(L.log)}`);
    check(!rectsOverlap(L.map, L.hud), "HUD does not cover the map", `map=${JSON.stringify(L.map)} hud=${JSON.stringify(L.hud)}`);
    check(!rectsOverlap(L.hud, L.log), "HUD and log do not overlap");
    check([L.map, L.hud, L.log].every((r) => inside(r, L.canvas)), "map, HUD and log fit inside the canvas");
    const tile = LEVELS && LEVELS.grid && LEVELS.grid.tileSize;
    if (tile) check(L.map.w >= s.map.cols * tile && L.map.h >= s.map.rows * tile, "map rect holds every row and column",
      `${s.map.cols}x${s.map.rows} tiles @ ${tile}px vs ${L.map.w}x${L.map.h}`);
  }
  await shot("01-floor1-start");

  // ---------- 5. god-mode bot: full run to victory ----------
  s = await newRun("GOD2024");
  await dbg("godMode", true);
  let won = false, botNote = "";
  for (let f = 1; f <= 5 && !won; f++) {
    await shot(`02-god-floor${s.floor}`);
    const startFloor = s.floor;
    for (let step = 0; step < 1500; step++) {
      if (s.screen === "victory") { won = true; break; }
      if (s.floor !== startFloor) break;
      if (s.player.x === s.exit.x && s.player.y === s.exit.y) { s = await act({ type: "descend" }); continue; }
      const p = bfs(s, s.player, s.exit);
      if (!p || !p.length) { botNote = `no path to exit on floor ${s.floor}`; break; }
      const [nx, ny] = p[0];
      s = await act({ type: "move", dx: nx - s.player.x, dy: ny - s.player.y });
    }
    if (botNote) break;
    if (!won && s.floor === startFloor) { botNote = `stuck on floor ${s.floor} after 1500 actions`; break; }
  }
  if (won) await shot("03-victory");
  check(won, "god-mode bot reaches the core on floor 5 and wins", won ? `turn ${s.turn}` : botNote || `ended on screen=${s.screen} floor=${s.floor}`);
  await dbg("godMode", false);

  // ---------- 6. normal bot: real rules, then death and restart ----------
  s = await newRun("REAL777");
  let firstHitChecked = false, outcome = "running", maxFloor = 1, actions = 0;
  const shotFloors = new Set();
  while (actions++ < 3000 && s.screen !== "dead" && s.screen !== "victory") {
    maxFloor = Math.max(maxFloor, s.floor);
    if (!shotFloors.has(s.floor)) { shotFloors.add(s.floor); await shot(`04-real-floor${s.floor}`); }
    const hpBefore = s.hp;
    const adj = s.enemies.find((e) => Math.abs(e.x - s.player.x) + Math.abs(e.y - s.player.y) === 1);
    const onItem = s.items.find((it) => it.x === s.player.x && it.y === s.player.y);
    if (adj) s = await act({ type: "move", dx: adj.x - s.player.x, dy: adj.y - s.player.y });
    else if (onItem) s = await act({ type: "pickup" });
    else if (s.hp <= s.maxHp * 0.4 && s.inventory.length) s = await act({ type: "use", slot: s.inventory[0].slot });
    else if (s.player.x === s.exit.x && s.player.y === s.exit.y) s = await act({ type: "descend" });
    else {
      const p = bfs(s, s.player, s.exit, true) || bfs(s, s.player, s.exit);
      if (!p || !p.length) s = await act({ type: "wait" });
      else s = await act({ type: "move", dx: p[0][0] - s.player.x, dy: p[0][1] - s.player.y });
    }
    if (!firstHitChecked && s.hp < hpBefore && s.screen === "playing") {
      firstHitChecked = true;
      await shot("05-first-hit");
      await sleep(1500);
      const after = await S();
      check(after.fx && after.fx.shake === 0 && after.fx.active === 0,
        "screen shake and hit effects stop within 1.5 s of a hit", JSON.stringify(after.fx));
      await shot("06-first-hit-plus-1.5s");
    }
  }
  outcome = s.screen;
  check(outcome === "dead" || outcome === "victory", "normal bot run ends in death or victory within 3000 actions",
    `ended on ${outcome}, floor ${s.floor}, ${actions} actions`);
  results.push({ pass: true, name: "normal bot result (info)", detail: `${outcome} on floor ${s.floor}, deepest ${maxFloor}, turn ${s.turn}` });
  if (!firstHitChecked) check(false, "screen shake check ran", "the bot was never hit; check shake by hand");

  if (outcome !== "dead") {
    // Force a death to test the restart path.
    s = await newRun("DEATH31337");
    await dbg("setHp", 1);
    const t = LEVELS && LEVELS.floors && LEVELS.floors[0].enemyTable && LEVELS.floors[0].enemyTable[0].type;
    for (const [dx, dy] of DIRS) if (await dbg("place", t, s.player.x + dx, s.player.y + dy)) break;
    for (let i = 0; i < 30 && s.screen !== "dead"; i++) s = await act({ type: "wait" });
  }
  if (check(s.screen === "dead", "death screen is reached (G2)", `screen=${s.screen}`)) {
    await shot("07-death");
    const oldSeed = s.seed;
    const t0 = Date.now();
    await page.keyboard.press("r");
    let r = await S();
    while (Date.now() - t0 < 2000 && !(r.screen === "playing" && r.floor === 1)) { await sleep(25); r = await S(); }
    const ms = Date.now() - t0;
    check(r.screen === "playing" && r.floor === 1 && ms < 1000, "R restarts on floor 1 in under 1 s (D3)", `${ms} ms, screen=${r.screen}`);
    check(String(r.seed) !== String(oldSeed), "restart uses a new seed", `old ${oldSeed}, new ${r.seed}`);
    check(r.hp === r.maxHp, "restart gives full HP (no carry-over, G2)");
  }

  // ---------- 7. throw stops at the first enemy; identification rule ----------
  // ---------- 7a. spells: targeting, cancel, cast spends MP ----------
  if (skip.has("spells")) { results.push({ pass: true, name: "spell section skipped (--skip spells, M1 only)" }); }
  else {
    s = await newRun("SPELL42");
    const spells = s.spells || [];
    if (check(spells.length >= 2, "state.spells lists at least the 2 starting spells", `${spells.length} spells`)) {
      if ((await page.evaluate(() => typeof window.GAME_TEST.debug.setMp)) === "function") await dbg("setMp", s.maxMp || 10);
      s = await S();
      const t0 = s.turn, mp0 = s.mp;
      await page.evaluate(() => window.GAME_TEST.press("1"));
      let tState = await S();
      check(tState.screen === "targeting", "pressing 1 enters targeting mode", `screen=${tState.screen}`);
      await shot("07a-targeting");
      await page.evaluate(() => window.GAME_TEST.press("Escape"));
      tState = await S();
      check(tState.screen === "playing" && tState.turn === t0 && tState.mp === mp0,
        "Esc cancels targeting with no turn or MP spent", `screen=${tState.screen} turn ${t0}->${tState.turn} mp ${mp0}->${tState.mp}`);
      for (const sp of spells.slice(0, 2)) {
        await newRun("SPELL42");
        if ((await page.evaluate(() => typeof window.GAME_TEST.debug.setMp)) === "function") await dbg("setMp", 10);
        s = await S();
        // Aim at the first open neighbouring direction; targeted spells get a walkable tile 2 away.
        let dx = 1, dy = 0, tx = s.player.x, ty = s.player.y;
        for (const [ddx, ddy] of DIRS) if (walkable(s, s.player.x + ddx * 2, s.player.y + ddy * 2) && walkable(s, s.player.x + ddx, s.player.y + ddy)) { dx = ddx; dy = ddy; tx = s.player.x + ddx * 2; ty = s.player.y + ddy * 2; break; }
        const mpBefore = s.mp, turnBefore = s.turn;
        s = await act({ type: "cast", spell: sp.slot, dx, dy, x: tx, y: ty });
        check(s.turn === turnBefore + 1 && s.mp === mpBefore - sp.cost,
          `casting ${sp.name} spends ${sp.cost} MP and one turn`, `mp ${mpBefore}->${s.mp}, turn ${turnBefore}->${s.turn}`);
      }
      await shot("07b-after-cast");
    }
  }

  // ---------- 7b. throw ----------
  s = await newRun("THROW5150");
  let throwSetup = null;
  if (skip.has("throw") || hookInfo.rules.hasThrow === false) { results.push({ pass: true, name: "throw section skipped (" + (skip.has("throw") ? "--skip throw" : "rules.hasThrow=false") + ")" }); }
  else {
  outer: for (const [dx, dy] of DIRS) {
    for (let k = 1; k <= 5; k++) if (!walkable(s, s.player.x + dx * k, s.player.y + dy * k)) continue outer;
    throwSetup = { dx, dy };
    break;
  }
  const enemyType = LEVELS && LEVELS.floors && LEVELS.floors[0].enemyTable && LEVELS.floors[0].enemyTable[0] && LEVELS.floors[0].enemyTable[0].type;
  const itemNames = [...new Set((LEVELS && LEVELS.floors || []).flatMap((f) => (f.itemTable || []).map((i) => i.type)))];
  if (!throwSetup) {
    // Find a floor tile with a straight run elsewhere: teleport is not in the contract, so try other seeds.
    for (let seed = 5151; seed < 5200 && !throwSetup; seed++) {
      s = await newRun("THROW" + seed);
      for (const [dx, dy] of DIRS) {
        let okLine = true;
        for (let k = 1; k <= 5; k++) if (!walkable(s, s.player.x + dx * k, s.player.y + dy * k)) okLine = false;
        if (okLine) { throwSetup = { dx, dy }; break; }
      }
    }
  }
  if (check(throwSetup && enemyType && itemNames.length, "throw test setup (straight 5-tile line, enemy and item names)")) {
    const { dx, dy } = throwSetup;
    const ex = s.player.x + dx * 3, ey = s.player.y + dy * 3;
    const placed = await dbg("place", enemyType, ex, ey);
    let slot = -1, thrownName = null, thrownKind = null;
    for (const n of itemNames) {
      const got = await dbg("give", n);
      s = await S();
      const inv = s.inventory.find((i) => i.slot === got);
      if (got >= 0 && inv && inv.throwable && !inv.known) { slot = got; thrownName = inv.name; thrownKind = n; break; }
    }
    if (check(placed && slot >= 0, "debug.place and debug.give work for the throw test", `placed=${placed} slot=${slot}`)) {
      const before = await S();
      const enemyBefore = before.enemies.find((e) => e.x === ex && e.y === ey);
      s = await act({ type: "throw", slot, dx, dy });
      const enemyAfter = s.enemies.find((e) => e.type === enemyBefore.type && Math.abs(e.x - ex) + Math.abs(e.y - ey) <= 1);
      const along = (it) => {
        for (let k = 1; k <= 12; k++) if (it.x === before.player.x + dx * k && it.y === before.player.y + dy * k) return k;
        return 0;
      };
      const newItems = s.items.filter((it) => !before.items.some((b) => b.x === it.x && b.y === it.y));
      const landedPast = newItems.filter((it) => along(it) > 3);
      const enemyHit = !enemyAfter || enemyAfter.hp !== enemyBefore.hp;
      const landedAtOrBefore = newItems.some((it) => along(it) > 0 && along(it) <= 3);
      check(landedPast.length === 0 && (enemyHit || landedAtOrBefore || newItems.length === 0),
        "thrown item stops at the first enemy in its path",
        landedPast.length ? `item landed ${along(landedPast[0])} tiles out, enemy was at 3` : (enemyHit ? "enemy took the hit" : "item landed at or before the enemy"));
      await shot("08-after-throw");
      const regot = await dbg("give", thrownKind);
      s = await S();
      const sameKind = s.inventory.find((i) => i.slot === regot);
      const identified = !!(sameKind && sameKind.known);
      const allowed = !!hookInfo.rules.throwIdentifies;
      check(allowed || !identified, "throwing does not identify an item unless the design says so",
        `rules.throwIdentifies=${allowed}, identified after throw=${identified}`);
    }
  }
  }

  // ---------- 8. every control key ----------
  s = await newRun("KEYS9090");
  const errsBefore = pageErrors.length;
  for (const c of hookInfo.controls) {
    if (/^r$/i.test(c.key)) continue;
    try { await page.evaluate((k) => window.GAME_TEST.press(k), c.key); } catch (e) { pageErrors.push(`press ${c.key}: ${e.message}`); }
    await page.evaluate(() => window.GAME_TEST.press("Escape"));
  }
  check(hookInfo.controls.length >= 6, "GAME_TEST.controls lists the controls table", `${hookInfo.controls.length} entries`);
  check(pageErrors.length === errsBefore, "every control key runs without a page error", pageErrors.slice(errsBefore, errsBefore + 3).join(" | "));
  await shot("09-after-controls");
} catch (e) {
  check(false, "playtest ran to the end", e.message.split("\n")[0]);
}

check(consoleErrors.length === 0, "zero console errors", consoleErrors.slice(0, 3).join(" | "));
check(pageErrors.length === 0, "zero page errors", pageErrors.slice(0, 3).join(" | "));
check(network.length === 0, "zero network requests", network.slice(0, 3).join(" | "));
await finish(0);
