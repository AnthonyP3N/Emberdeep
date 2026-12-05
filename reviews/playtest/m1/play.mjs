// QA M1 real-keys playtest for Emberdeep (task 04).
// Run from the project folder:   node reviews/playtest/m1/play.mjs
// Opens output/game/index.html from file://, plays it with real key presses
// (page.keyboard.press), saves screenshots p*.png next to this file, writes
// play-report.json, prints one PASS/FAIL line per check, then
// "PLAY PASS (n checks)" or "PLAY FAIL (k of n checks failed)".
// GAME_TEST.state() is only read to verify results; debug helpers are used only
// where the task allows it (godMode while walking to stairs, place() to stage a
// rat next to the knight, gotoFloor() as a fallback and in the generation sweep).
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { chromium } from "playwright";

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, "..", "..", "..");
const gameUrl = pathToFileURL(path.join(root, "output", "game", "index.html")).href;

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

// ---- grid helpers (same movement rule as design 4.3: no corner cutting) ----
const DIRS = [[0, -1], [1, 0], [0, 1], [-1, 0], [-1, -1], [1, -1], [-1, 1], [1, 1]];
const KEY_FOR = { "0,-1": "ArrowUp", "1,0": "ArrowRight", "0,1": "ArrowDown", "-1,0": "ArrowLeft",
  "-1,-1": "y", "1,-1": "u", "-1,1": "b", "1,1": "n" };
const isOpen = (s, x, y) => y >= 0 && y < s.map.rows && x >= 0 && x < s.map.cols && s.map.tiles[y][x] !== "#";
const canStep = (s, x, y, dx, dy) => isOpen(s, x + dx, y + dy) &&
  (!dx || !dy || (isOpen(s, x + dx, y) && isOpen(s, x, y + dy)));
const cheb = (a, b) => Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y));
const enemyAt = (s, x, y) => s.enemies.find((e) => e.x === x && e.y === y);

function pathTo(s, goal) {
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
      prev.set(n, idx);
      q.push(n);
    }
  }
  if (!prev.has(g)) return null;
  const steps = [];
  for (let c = g; prev.get(c) !== -1; c = prev.get(c)) {
    const p = prev.get(c);
    steps.unshift([(c % cols) - (p % cols), Math.floor(c / cols) - Math.floor(p / cols)]);
  }
  return steps;
}

const visited = [];
async function walkTo(goal, maxSteps = 600, nearShot = null) {
  for (let i = 0; i < maxSteps; i++) {
    const s = await st();
    visited.push({ ...s.player });
    if (s.screen !== "playing") return false;
    if (s.player.x === goal.x && s.player.y === goal.y) return true;
    const steps = pathTo(s, goal);
    if (!steps || !steps.length) return false;
    if (nearShot && steps.length === 1) { await shot(nearShot); nearShot = null; }
    await key(KEY_FOR[steps[0].join(",")]); // bumping a rat on the way attacks it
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

// ======================= 1. Title screen and typed seed =======================
await page.goto(gameUrl);
await page.waitForFunction(() => !!window.GAME_TEST);
let s = await st();
check(s.screen === "title", "page opens on the title screen (file://)", "screen=" + s.screen);
await shot("p01-title");
for (const ch of "qa7seedx") await key(ch);
await key("Backspace");
s = await st();
check(s.screen === "title" && s.seed === "QA7SEED", "typing q a 7 s e e d x + Backspace on the title gives seed QA7SEED", "seed=" + s.seed);
await shot("p02-title-typed-seed");
await key("Enter");
s = await st();
check(s.screen === "playing" && s.seed === "QA7SEED" && s.floor === 1 && s.turn === 0 && s.hp === 10,
  "Enter starts Floor 1 with the typed seed at full HP", `screen=${s.screen} seed=${s.seed} floor=${s.floor} turn=${s.turn} hp=${s.hp}`);
check(s.enemies.every((e) => e.type === "Grave Rat") && s.enemies.length === 4, "Floor 1 has exactly 4 Grave Rats (budget 4, cost 1)", s.enemies.length);
await shot("p03-floor1-start");
const typedFloor1 = s.map.tiles.join("\n");

// ======================= 2. Idle: nothing changes =======================
const idleA = JSON.stringify(await st());
await sleep(1500);
const idleB = JSON.stringify(await st());
check(idleA === idleB, "nothing changes while idle for 1.5 s (G3)");

// ======================= 3. Movement keys (16) and waits =======================
const DELTA = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0], w: [0, -1], s: [0, 1],
  a: [-1, 0], d: [1, 0], k: [0, -1], j: [0, 1], h: [-1, 0], l: [1, 0], y: [-1, -1], u: [1, -1], b: [-1, 1], n: [1, 1] };
const pairs = [["ArrowUp", "ArrowDown"], ["ArrowLeft", "ArrowRight"], ["w", "s"], ["a", "d"], ["k", "j"], ["h", "l"], ["y", "n"], ["u", "b"]];
const moveFails = [];
for (const pair of pairs) {
  for (const k of pair) {
    const before = await st();
    const [dx, dy] = DELTA[k];
    const tx = before.player.x + dx;
    const ty = before.player.y + dy;
    if (!canStep(before, before.player.x, before.player.y, dx, dy) || enemyAt(before, tx, ty)) { moveFails.push(k + ":blocked"); continue; }
    await key(k);
    const after = await st();
    if (after.player.x !== tx || after.player.y !== ty || after.turn !== before.turn + 1) moveFails.push(k);
  }
}
check(moveFails.length === 0, "each of Arrows, WASD, h j k l, y u b n moves 1 tile in its direction and costs exactly 1 turn (16 keys)",
  moveFails.length ? "failed: " + moveFails.join(" ") : "16/16");
for (const k of ["Space", "."]) {
  const before = await st();
  await key(k);
  const after = await st();
  check(after.turn === before.turn + 1 && after.player.x === before.player.x && after.player.y === before.player.y,
    `'${k}' waits one turn in place`, `turn ${before.turn} -> ${after.turn}`);
}
{
  // walk north with 'k' until the next step is a wall, then bump it
  let bumped = false;
  for (let i = 0; i < 12 && !bumped; i++) {
    const mid = await st();
    if (canStep(mid, mid.player.x, mid.player.y, 0, -1)) { await key("k"); continue; }
    await key("k");
    const after = await st();
    check(after.turn === mid.turn && after.player.x === mid.player.x && after.player.y === mid.player.y,
      "bumping a wall spends no turn and does not move", `turn ${mid.turn} -> ${after.turn}`);
    bumped = true;
  }
  if (!bumped) note("wall bump", "no wall reached within 12 steps north; skipped");
}
{
  const before = await st();
  await key(">");
  const after = await st();
  check(after.turn === before.turn && after.screen === "playing" && after.log[after.log.length - 1] === "No stairs here.",
    "'>' off the stairs logs 'No stairs here.' and spends no turn", `turn ${before.turn} -> ${after.turn}, log="${after.log[after.log.length - 1]}"`);
}

// ======================= 4. Fight a Grave Rat (first strike) =======================
{
  let fought = false;
  let waits = 0;
  let prevHp = (await st()).hp;
  let lastAction = "";
  for (let i = 0; i < 400 && !fought; i++) {
    s = await st();
    if (s.screen !== "playing" || !s.enemies.length) break;
    const p = s.player;
    const adj = s.enemies.find((e) => cheb(e, p) === 1 && canStep(s, p.x, p.y, e.x - p.x, e.y - p.y));
    if (adj) {
      note("rat came adjacent", `after '${lastAction}', hp ${prevHp} -> ${s.hp} on that turn`);
      if (lastAction === "wait") check(s.hp === prevHp, "a Grave Rat that steps adjacent does not bite on the same action (first strike, D2)", `hp ${prevHp} -> ${s.hp}`);
      await shot("p04-rat-adjacent-telegraph");
      const ratsBefore = s.enemies.length;
      await key(KEY_FOR[[adj.x - p.x, adj.y - p.y].join(",")]);
      const after = await st();
      await page.screenshot({ path: path.join(here, "p05-hit.png") });
      shots.push("p05-hit.png");
      const last = after.log.slice(-2).join(" | ");
      check(after.enemies.length === ratsBefore - 1 && /slay a Grave Rat/.test(last) && after.turn === s.turn + 1,
        "bump melee with the 2-dmg Chipped Sword kills a 2-HP Grave Rat in one hit (1 turn)", `rats ${ratsBefore} -> ${after.enemies.length}; log: ${last}`);
      check(after.fx.shake === 0 && after.fx.active === 0, "fx right after the hit (M1 has no juice yet)", JSON.stringify(after.fx));
      await sleep(1000);
      await shot("p06-hit-plus-1s");
      const later = await st();
      check(later.fx.shake === 0 && later.fx.active === 0 && JSON.stringify({ ...later, fx: 0 }) === JSON.stringify({ ...after, fx: 0 }),
        "1 s after the hit: fx is 0 and nothing changed", JSON.stringify(later.fx));
      fought = true;
      break;
    }
    let best = null;
    for (const e of s.enemies) {
      const steps = pathTo(s, e);
      if (steps && (!best || steps.length < best.steps.length)) best = { e, steps };
    }
    if (!best) break;
    const nx = p.x + best.steps[0][0];
    const ny = p.y + best.steps[0][1];
    const wouldBeAdjacent = s.enemies.some((e) => cheb(e, { x: nx, y: ny }) <= 1);
    prevHp = s.hp;
    if ((best.steps.length <= 2 || wouldBeAdjacent) && waits < 4) { await key("."); waits++; lastAction = "wait"; continue; }
    waits = 0;
    await key(KEY_FOR[best.steps[0].join(",")]);
    lastAction = "step";
  }
  check(fought, "found and fought a Grave Rat on Floor 1 with real keys");
}

// ======================= 5. Mid-run keys: r (no effect), Shift+R =======================
{
  const before = await st();
  await key("r");
  const mid = await st();
  check(mid.seed === before.seed && mid.turn === before.turn, "plain 'r' mid-run does nothing", `seed ${mid.seed} turn ${mid.turn}`);
  const t0 = Date.now();
  await key("Shift+R");
  const after = await st();
  const dt = Date.now() - t0;
  check(after.screen === "playing" && after.seed !== before.seed && after.floor === 1 && after.turn === 0 && after.hp === 10 && dt < 1000,
    "Shift+R mid-run starts Floor 1 of a new seed at full HP in under 1 s", `${before.seed} -> ${after.seed}, ${dt} ms, turn=${after.turn} hp=${after.hp}`);
  await shot("p07-after-shift-r");
}

// ======================= 6. Staged rat: telegraph is honest =======================
{
  s = await st();
  const p = s.player;
  let placed = null;
  for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    if (isOpen(s, p.x + dx, p.y + dy) && isOpen(s, p.x + 2 * dx, p.y + 2 * dy) && !enemyAt(s, p.x + 2 * dx, p.y + 2 * dy)) {
      if (await dbg("place", "Grave Rat", p.x + 2 * dx, p.y + 2 * dy)) { placed = { dx, dy }; break; }
    }
  }
  if (check(!!placed, "debug.place stages an awake Grave Rat 2 tiles from the knight")) {
    const s0 = await st();
    await key(".");
    const s1 = await st();
    const rat = s1.enemies.find((e) => cheb(e, s1.player) === 1);
    check(!!rat && s1.hp === s0.hp, "turn 1: the rat steps adjacent and does not bite (telegraph turn)", `hp ${s0.hp} -> ${s1.hp}, adjacent=${!!rat}`);
    await shot("p08-staged-rat-telegraph");
    await key(".");
    const s2 = await st();
    check(s2.hp === s1.hp - 1 && /bites you for 1/.test(s2.log[s2.log.length - 1]), "turn 2: staying adjacent, the rat bites for exactly 1",
      `hp ${s1.hp} -> ${s2.hp}; log: ${s2.log[s2.log.length - 1]}`);
    const r2 = s2.enemies.find((e) => cheb(e, s2.player) === 1) || { x: -9, y: -9 };
    if (r2.x >= 0) await key(KEY_FOR[[r2.x - s2.player.x, r2.y - s2.player.y].join(",")]);
    const s3 = await st();
    check(!s3.enemies.some((e) => e.x === r2.x && e.y === r2.y) && s3.hp === s2.hp, "bumping it kills it before it bites again",
      `log: ${s3.log[s3.log.length - 1]}`);
    // two more zero-turn messages so 5 have been written since the run began
    await key("g");
    await key(">");
    const s4 = await st();
    const want = [s2.log[s2.log.length - 1], s3.log[s3.log.length - 1], "Nothing here.", "No stairs here."];
    check(s4.log.length === 4 && JSON.stringify(s4.log) === JSON.stringify(want) && s4.turn === s3.turn,
      "after 5 messages the log keeps exactly the last 4, newest last ('g' and '>' spend no turn)", JSON.stringify(s4.log));
    await shot("p09-log-four-lines");
  }
}

// ======================= 7. Descend floors with real keys =======================
// God mode only so the walk to the stairs cannot die; all moves are real keys.
await dbg("godMode", true);
const descentKeys = { 1: ">", 2: "Enter", 3: ">", 4: "Enter" };
let reached5 = true;
for (let f = 1; f <= 4; f++) {
  s = await st();
  if (s.floor !== f) { reached5 = false; break; }
  visited.length = 0;
  const startTile = { ...s.player };
  const ok = await walkTo(s.exit, 600, f === 1 ? "p10a-floor1-next-to-stairs" : null);
  check(ok, `walked to the stairs on Floor ${f} with real keys`, `stairs at ${s.exit.x},${s.exit.y}`);
  if (!ok) { reached5 = false; break; }
  if (f === 1) {
    // AC-06 pixel check: visible vs remembered vs never-seen tiles
    const here1 = await st();
    await sleep(80);
    const pl = here1.player;
    let vis = null;
    for (const [dx, dy] of DIRS) {
      const x = pl.x + dx, y = pl.y + dy;
      if (isOpen(here1, x, y) && !enemyAt(here1, x, y) && !(x === here1.exit.x && y === here1.exit.y)) { vis = { x, y }; break; }
    }
    const remembered = Math.hypot(startTile.x - pl.x, startTile.y - pl.y) > 8 ? startTile : null;
    let unseen = null;
    for (let y = 1; y < here1.map.rows - 1 && !unseen; y++) {
      for (let x = 1; x < here1.map.cols - 1 && !unseen; x++) {
        if (!isOpen(here1, x, y)) continue;
        if (visited.every((v) => Math.hypot(v.x - x, v.y - y) > 9)) unseen = { x, y };
      }
    }
    let remWall = null;
    if (remembered) {
      for (let y = 0; y < here1.map.rows && !remWall; y++) {
        for (let x = 0; x < here1.map.cols && !remWall; x++) {
          if (isOpen(here1, x, y)) continue;
          const nearStart = Math.hypot(startTile.x - x, startTile.y - y) <= 4;
          const farNow = Math.hypot(pl.x - x, pl.y - y) > 8;
          const touchesOpen = DIRS.some(([dx, dy]) => isOpen(here1, x + dx, y + dy));
          if (nearStart && farNow && touchesOpen) remWall = { x, y };
        }
      }
    }
    if (vis && remembered && unseen) {
      const lv = await tileLum(vis.x, vis.y);
      const lr = await tileLum(remembered.x, remembered.y);
      const lu = await tileLum(unseen.x, unseen.y);
      const lw = remWall ? await tileLum(remWall.x, remWall.y) : -1;
      note("AC-06 luminance", `visible floor ${lv}, remembered floor ${lr}, remembered wall ${lw}, never-seen floor ${lu}`);
      check(lu < 11, "never-seen tile is drawn as the black background (hidden)", `lum ${lu} at ${unseen.x},${unseen.y}`);
      check(lr < lv * 0.6, "remembered (out of sight) floor is dimmed vs. a visible floor tile", `remembered ${lr} vs visible ${lv}`);
      check(lw > lu + 5, "remembered walls stay readable (brighter than never-seen black)", `remembered wall ${lw} vs never-seen ${lu}`);
    } else {
      note("AC-06 luminance", "could not pick sample tiles on this seed");
    }
    await shot("p10-floor1-on-stairs-fog");
  }
  const before = await st();
  const k = descentKeys[f];
  const t0 = Date.now();
  await key(k);
  const tr = await st();
  check(tr.screen === "transition" && tr.floor === f + 1 && tr.turn === before.turn + 1,
    `'${k}' on the stairs of Floor ${f} starts the transition to Floor ${f + 1} (1 turn)`, `screen=${tr.screen} floor=${tr.floor}`);
  if (f === 1) {
    await shot("p11-transition-floor2");
    await page.waitForFunction(() => window.GAME_TEST.state().screen === "playing", null, { polling: 20, timeout: 3000 });
    const dt = Date.now() - t0;
    check(dt <= 1100, "transition ends by itself within about 1 s (design 800 ms, cap 1000)", dt + " ms incl. screenshot");
  } else if (f === 2) {
    await shot("p12-transition-floor3");
    await key("ArrowLeft");
    const still = await st();
    check(still.screen === "transition" && still.player.x === tr.player.x && still.player.y === tr.player.y && still.turn === tr.turn,
      "a movement key during the transition is ignored");
    await key("Enter");
    const after = await st();
    check(after.screen === "playing" && after.floor === 3 && after.turn === tr.turn, "Enter skips the transition at once (no turn spent)",
      `screen=${after.screen} floor=${after.floor}`);
  } else {
    await page.waitForFunction(() => window.GAME_TEST.state().screen === "playing", null, { polling: 20, timeout: 3000 });
  }
  const arrived = await st();
  check(arrived.log[arrived.log.length - 1] === "You enter the " + ["", "Flooded Cellars", "Ossuary", "Sunken Chapel", "Ember Forge", "Heart Sanctum"][f + 1] + ".",
    `Floor ${f + 1} start logs its name`, arrived.log[arrived.log.length - 1]);
}
s = await st();
if (!reached5 || s.floor !== 5) {
  note("floor 5", "real-key descent did not reach Floor 5; using debug.gotoFloor(5)");
  await dbg("gotoFloor", 5);
  s = await st();
}
check(s.floor === 5 && s.exit.kind === "core" && s.enemies.length === 0, "Floor 5 (Heart Sanctum) has the Heartflame altar (exit.kind core); no M1 enemy types in its table",
  `floor=${s.floor} kind=${s.exit.kind} enemies=${s.enemies.length}`);
await shot("p13-floor5-start");
{
  const ok = await walkTo(s.exit, 600, "p13a-floor5-next-to-altar");
  check(ok, "walked to the Heartflame altar on Floor 5 with real keys");
  const onAltar = await st();
  check(onAltar.log[onAltar.log.length - 1] === "Enter to relight the Heartflame.", "standing on the altar prompts the relight", onAltar.log[onAltar.log.length - 1]);
  await shot("p14-floor5-on-altar");
  await key("Enter");
  const v = await st();
  check(v.screen === "victory", "Enter on the altar relights the Heartflame and shows the victory screen", "screen=" + v.screen);
  await shot("p15-victory");
  const t0 = Date.now();
  await key("r");
  const after = await st();
  const dt = Date.now() - t0;
  check(after.screen === "playing" && after.floor === 1 && after.hp === 10 && after.turn === 0 && after.seed !== v.seed && dt < 1000,
    "R on the victory screen starts Floor 1 of a new seed at full HP in under 1 s", `${v.seed} -> ${after.seed}, ${dt} ms`);
}

// ======================= 8. Die to a Grave Rat and press R =======================
{
  s = await st();
  check(s.hp === 10, "new run is not in god mode carry-over (full HP, normal rules)", "hp=" + s.hp);
  const p = s.player;
  let ok = false;
  for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    if (isOpen(s, p.x + dx, p.y + dy) && await dbg("place", "Grave Rat", p.x + dx, p.y + dy)) { ok = true; break; }
  }
  check(ok, "staged a Grave Rat next to the knight");
  let waits = 0;
  for (; waits < 30; waits++) {
    const cur = await st();
    if (cur.screen !== "playing") break;
    await key("Space");
  }
  const d = await st();
  check(d.screen === "dead" && d.hp === 0 && waits === 10, "standing next to a rat and waiting: dead after exactly 10 bites (1 dmg each, no one-shot, R1)",
    `screen=${d.screen} waits=${waits}`);
  await shot("p16-death");
  const t0 = Date.now();
  await key("r");
  const after = await st();
  const dt = Date.now() - t0;
  check(after.screen === "playing" && after.floor === 1 && after.hp === 10 && after.turn === 0 && after.seed !== d.seed && dt < 1000,
    "R on the death screen starts Floor 1 of a new seed at full HP in under 1 s (D3)", `${d.seed} -> ${after.seed}, ${dt} ms`);
  await shot("p17-after-r");
}

// ======================= 9. ?seed=ABC123 and typed-seed replay =======================
let urlFloors = null;
{
  await page.goto(gameUrl + "?seed=ABC123");
  await page.waitForFunction(() => !!window.GAME_TEST);
  s = await st();
  check(s.screen === "title" && s.seed === "ABC123", "?seed=ABC123 prefills the title seed box", "seed=" + s.seed);
  await shot("p18-url-seed-title");
  await key("Enter");
  s = await st();
  check(s.screen === "playing" && s.seed === "ABC123", "Enter starts the run with seed ABC123 (shown in the HUD)", "seed=" + s.seed);
  await shot("p19-url-seed-hud");
  urlFloors = [s.map.tiles.join("\n")];
  for (let f = 2; f <= 5; f++) { await dbg("gotoFloor", f); urlFloors.push((await st()).map.tiles.join("\n")); }
}
{
  await page.goto(gameUrl);
  await page.waitForFunction(() => !!window.GAME_TEST);
  for (const ch of "ABC123") await key(ch);
  await key("Enter");
  s = await st();
  const typed = [s.map.tiles.join("\n")];
  for (let f = 2; f <= 5; f++) { await dbg("gotoFloor", f); typed.push((await st()).map.tiles.join("\n")); }
  check(s.seed === "ABC123" && typed.every((t, i) => t === urlFloors[i]), "typed seed ABC123 gives the same 5 floors as ?seed=ABC123 (G5)");
  check(new Set(typed).size === 5, "the 5 floors of seed ABC123 are all different");
  check(typed[0] !== typedFloor1, "seed ABC123 Floor 1 differs from seed QA7SEED Floor 1 (G1)");
}
{
  await page.goto(gameUrl + "?seed=abc123");
  await page.waitForFunction(() => !!window.GAME_TEST);
  const t = await st();
  await key("Enter");
  const r = await st();
  note("lowercase URL seed", `?seed=abc123 -> title shows "${t.seed}", run seed "${r.seed}", same Floor 1 as typed ABC123: ${r.map.tiles.join("\n") === urlFloors[0]}`);
}

// ======================= 10. Generation sweep (1000 floors) =======================
{
  await page.goto(gameUrl);
  await page.waitForFunction(() => !!window.GAME_TEST);
  const sweep = await page.evaluate((nSeeds) => {
    const T = window.GAME_TEST;
    const L = window.LEVELS;
    const fails = [];
    let floors = 0;
    const t0 = performance.now();
    const open = (m, x, y) => y >= 0 && y < m.rows && x >= 0 && x < m.cols && m.tiles[y][x] !== "#";
    function flood(m, from, blocked) {
      const seen = new Uint8Array(m.cols * m.rows);
      const q = [from.y * m.cols + from.x];
      seen[q[0]] = 1;
      for (let i = 0; i < q.length; i++) {
        const x = q[i] % m.cols, y = (q[i] - x) / m.cols;
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const n = (y + dy) * m.cols + x + dx;
          if (!open(m, x + dx, y + dy) || seen[n] || n === blocked) continue;
          seen[n] = 1;
          q.push(n);
        }
      }
      return { seen, list: q };
    }
    for (let i = 0; i < nSeeds; i++) {
      const seed = "SW" + (i * 7919 + 13).toString(36).toUpperCase();
      try { T.newRun(seed); } catch (e) { fails.push(seed + " newRun threw " + e.message); continue; }
      for (let f = 1; f <= 5; f++) {
        try { if (f > 1) T.debug.gotoFloor(f); } catch (e) { fails.push(seed + " F" + f + " threw " + e.message); continue; }
        const s = T.state();
        floors++;
        const m = s.map, p = s.player, ex = s.exit;
        if (s.floor !== f) { fails.push(seed + " F" + f + " wrong floor " + s.floor); continue; }
        if (!flood(m, p, -1).seen[ex.y * m.cols + ex.x]) fails.push(seed + " F" + f + " exit unreachable");
        if (ex.kind !== (f === 5 ? "core" : "stairs")) fails.push(seed + " F" + f + " exit kind " + ex.kind);
        for (const e of s.enemies) {
          if (Math.abs(e.x - p.x) + Math.abs(e.y - p.y) < L.fairness.minSpawnDistanceFromPlayer) fails.push(seed + " F" + f + " enemy within 6");
          if (!open(m, e.x, e.y) || (e.x === ex.x && e.y === ex.y)) fails.push(seed + " F" + f + " enemy on wall/exit");
        }
        const want = f <= 4 ? L.floors[f - 1].enemyBudget : 0;
        if (s.enemies.length !== want) fails.push(seed + " F" + f + " rats " + s.enemies.length + " != " + want);
        if (f === 5) {
          let found = false;
          for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
            const tx = ex.x + 3 * dx, ty = ex.y + 3 * dy;
            if (!open(m, tx, ty)) continue;
            const comp = flood(m, ex, ty * m.cols + tx);
            if (comp.seen[p.y * m.cols + p.x]) continue;
            const xs = comp.list.map((q) => q % m.cols), ys = comp.list.map((q) => Math.floor(q / m.cols));
            const square = comp.list.length === 9 && Math.max(...xs) - Math.min(...xs) === 2 && Math.max(...ys) - Math.min(...ys) === 2;
            const midX = (Math.max(...xs) + Math.min(...xs)) / 2, midY = (Math.max(...ys) + Math.min(...ys)) / 2;
            const farSide = midX === ex.x + dx && midY === ex.y + dy;
            let roomOut = true;
            for (let k = 1; k <= 4; k++) if (!open(m, tx + k * dx, ty + k * dy)) roomOut = false;
            if (square && farSide && roomOut) found = true;
          }
          if (!found) fails.push(seed + " F5 altar alcove geometry (3x3, single threshold 3 tiles out, 4-tile approach) not found");
        }
      }
    }
    return { floors, failCount: fails.length, fails: fails.slice(0, 10), ms: Math.round(performance.now() - t0) };
  }, 200);
  check(sweep.failCount === 0, `generation sweep: ${sweep.floors} floors (200 seeds x 5): exit reachable, no enemy within 6, rat count = budget (4/6/9/12, F5 0), F5 3x3 alcove with one threshold 3 tiles from the altar and a 4-tile approach, no throw`,
    sweep.failCount ? sweep.fails.join("; ") : `0 failures in ${sweep.ms} ms`);
}

// ======================= 11. Errors and network =======================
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
