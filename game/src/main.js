// Ashen Banner — game controller: screens, selection, movement animation, combat playback,
// the enemy phase, campaign progression and the render loop. Rules live in world.js, the
// enemy commander in ai.js, drawing in render.js / panels.js / unit-art.js.

import { CLASSES } from './config.js';
import {
  createBattle, reachableTiles, targetsFrom, threatTiles, combatForecast,
  resolveAttack, resolveHeal, beginPhase, endEnemyPhase, unitAt, terrainAt, living,
} from './world.js';
import { planUnitAction, phaseOrder } from './ai.js';
import { VIEW_W, VIEW_H, drawBoard, tileAtPixel, tileCenter } from './render.js';
import { drawTopBar, drawPanel, drawBanner, drawHelp, drawTitle, drawEndScreen, buttonAt, BUTTONS } from './panels.js';
import { attachInput } from './input.js';
import { setupShot } from './shots.js';

const canvas = document.getElementById('game');
canvas.width = VIEW_W; canvas.height = VIEW_H;
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');
const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') || 7);

const view = {
  screen: 'title', battle: createBattle(0, seed),
  selected: null, reach: null, threatIds: null, hover: null, cursor: { x: 1, y: 4 },
  cardUnit: null, cardTerrain: null, forecast: null, previewPath: null,
  floaters: [], projectiles: [], anim: null, banner: null,
  busy: false, canUndo: false, showHelp: false,
};
let pendingMove = null; // {unit, fromX, fromY} — undoable until the unit acts
let carryHp = null;
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

function say(msg) { if (statusEl) statusEl.textContent = msg; }

function clearSelection() {
  view.selected = null; view.reach = null; view.threatIds = null;
  view.forecast = null; view.previewPath = null;
}

function select(unit) {
  view.selected = unit;
  view.reach = reachableTiles(view.battle, unit);
  view.threatIds = threatTiles(view.battle, unit, view.reach);
  view.cardUnit = unit;
  view.cardTerrain = terrainAt(view.battle, unit.x, unit.y);
  view.forecast = null; view.previewPath = null;
  say(`${unit.name}, ${CLASSES[unit.cls].label}, selected.`);
}

// Best tile to strike `target` from: cheapest path, then best terrain.
function attackDest(unit, target) {
  let best = null;
  for (const node of view.reach.values()) {
    if (!targetsFrom(view.battle, unit, node.x, node.y).some((t) => t.id === target.id)) continue;
    const score = node.cost - terrainAt(view.battle, node.x, node.y).def * 0.6;
    if (!best || score < best.score) best = { node, score };
  }
  return best?.node || null;
}

function updateHover(tile) {
  view.hover = tile;
  view.forecast = null; view.previewPath = null;
  if (!tile || view.screen !== 'battle') return;
  const u = unitAt(view.battle, tile.x, tile.y);
  if (u) { view.cardUnit = u; view.cardTerrain = terrainAt(view.battle, u.x, u.y); }
  else if (view.selected) { view.cardUnit = view.selected; view.cardTerrain = terrainAt(view.battle, tile.x, tile.y); }
  const sel = view.selected;
  if (!sel || view.busy || view.battle.phase !== 'player') return;
  if (u && u.id !== sel.id && view.threatIds?.has(u.id)) {
    const dest = pendingMove ? view.reach.get(`${sel.x},${sel.y}`) : attackDest(sel, u);
    if (dest) {
      view.previewPath = pendingMove ? null : dest.path;
      if (!CLASSES[sel.cls].heal) {
        const ghost = { ...sel, x: dest.x, y: dest.y };
        view.forecast = {
          attacker: sel, defender: u,
          result: combatForecast(view.battle, ghost, u, dest.path.length - 1),
        };
      }
    }
    return;
  }
  if (!pendingMove && view.reach?.has(`${tile.x},${tile.y}`)) {
    view.previewPath = view.reach.get(`${tile.x},${tile.y}`).path;
  }
}

async function animateMove(unit, path) {
  if (path.length < 2) return;
  view.busy = true;
  const speed = unit.cls === 'cavalry' ? 95 : 125; // ms per tile
  for (let i = 1; i < path.length; i++) {
    const a = tileCenter(path[i - 1].x, path[i - 1].y);
    const b = tileCenter(path[i].x, path[i].y);
    const start = performance.now();
    await new Promise((resolve) => {
      const step = (now) => {
        const k = Math.min(1, (now - start) / speed);
        view.anim = { unitId: unit.id, px: a.px + (b.px - a.px) * k, py: a.py + (b.py - a.py) * k - Math.sin(k * Math.PI) * 5 };
        if (k < 1) requestAnimationFrame(step); else resolve();
      };
      requestAnimationFrame(step);
    });
  }
  view.anim = null;
  view.busy = false;
}

async function moveUnit(unit, node) {
  const fromX = unit.x, fromY = unit.y;
  await animateMove(unit, node.path);
  unit.x = node.x; unit.y = node.y;
  unit.movedTiles = node.path.length - 1;
  return { fromX, fromY };
}

function addFloater(unit, text, color, size = 26) {
  const { px, py } = tileCenter(unit.x, unit.y);
  view.floaters.push({ text, x: px, y: py - 42, color, size, t: 0 });
}

async function playCombat(attacker, target, kind) {
  view.busy = true;
  const ranged = Math.abs(attacker.x - target.x) + Math.abs(attacker.y - target.y) > 1;
  if (ranged || kind === 'heal') {
    const a = tileCenter(attacker.x, attacker.y), b = tileCenter(target.x, target.y);
    const proj = {
      kind: kind === 'heal' ? 'heal' : attacker.cls === 'archer' ? 'arrow' : 'bolt',
      x1: a.px, y1: a.py - 18, x2: b.px, y2: b.py - 10, arc: 42, t: 0,
    };
    view.projectiles.push(proj);
    await wait(430);
    view.projectiles = view.projectiles.filter((p) => p !== proj);
  } else {
    await wait(180);
  }
  const events = kind === 'heal'
    ? resolveHeal(view.battle, attacker, target)
    : resolveAttack(view.battle, attacker, target, attacker.movedTiles);
  for (const e of events) {
    const defender = view.battle.units.find((u) => u.id === e.defenderId);
    if (e.type === 'miss') addFloater(defender, e.reason, '#cfe8ff', 23);
    else if (e.type === 'death') addFloater(defender, 'FALLEN', '#ff8a7a', 24);
    else if (e.type === 'heal') addFloater(defender, `+${-e.damage}`, '#7dff8a', 27);
    else addFloater(defender, e.type === 'crit' ? `-${e.damage} CRIT!` : `-${e.damage}`,
      e.type === 'crit' ? '#ffd24d' : '#ffffff', e.type === 'crit' ? 30 : 26);
    if (events.length > 1) await wait(340);
  }
  attacker.acted = true;
  pendingMove = null; view.canUndo = false;
  clearSelection();
  view.busy = false;
  await afterAction();
}

async function afterAction() {
  if (view.battle.winner) {
    await wait(750);
    view.screen = 'end';
    say(view.battle.winner === 'player' ? 'Victory!' : 'Defeat.');
    return;
  }
  // Auto-select the next ready unit so the turn flows.
  if (view.battle.phase === 'player' && view.screen === 'battle') {
    const next = living(view.battle, 'player').find((u) => !u.acted);
    if (next) select(next);
  }
}

async function playerActOn(target) {
  const sel = view.selected;
  if (!sel || view.busy) return;
  const kind = CLASSES[sel.cls].heal ? 'heal' : 'attack';
  if (!pendingMove) {
    const dest = attackDest(sel, target);
    if (!dest) return;
    const { fromX, fromY } = await moveUnit(sel, dest);
    pendingMove = { unit: sel, fromX, fromY };
    view.canUndo = true;
    view.reach = reachableTiles(view.battle, sel);
  }
  await playCombat(sel, target, kind);
}

async function playerMoveTo(tile) {
  const sel = view.selected;
  const node = view.reach?.get(`${tile.x},${tile.y}`);
  if (!sel || !node || pendingMove || view.busy) return;
  if (node.x === sel.x && node.y === sel.y) { // click self: wait
    sel.acted = true;
    view.battle.log.push(`${sel.name} waits.`);
    clearSelection();
    await afterAction();
    return;
  }
  const { fromX, fromY } = await moveUnit(sel, node);
  pendingMove = { unit: sel, fromX, fromY };
  view.canUndo = true;
  // Now choose: strike a foe in range, or click the unit again to wait. Esc undoes.
  view.reach = new Map([[`${sel.x},${sel.y}`, { x: sel.x, y: sel.y, cost: 0, path: [{ x: sel.x, y: sel.y }] }]]);
  view.threatIds = new Set(targetsFrom(view.battle, sel, sel.x, sel.y).map((t) => t.id));
  view.previewPath = null;
  if (view.threatIds.size === 0) {
    sel.acted = true;
    pendingMove = null; view.canUndo = false;
    clearSelection();
    await afterAction();
  } else {
    say(`${sel.name} moved. Choose a target, click the unit to wait, or Esc to undo.`);
  }
}

function undoMove() {
  if (!pendingMove || view.busy) return;
  const { unit, fromX, fromY } = pendingMove;
  unit.x = fromX; unit.y = fromY; unit.movedTiles = 0;
  pendingMove = null; view.canUndo = false;
  select(unit);
}

async function runEnemyPhase() {
  if (view.busy || view.battle.phase !== 'player' || view.screen !== 'battle') return;
  clearSelection();
  pendingMove = null; view.canUndo = false;
  beginPhase(view.battle, 'enemy');
  view.banner = { title: 'ENEMY PHASE', sub: `Turn ${view.battle.turn} — ${view.battle.map.objective}`, enemy: true, t: 0 };
  view.busy = true;
  await wait(950);
  view.busy = false;
  for (const unit of phaseOrder(view.battle, 'enemy')) {
    if (view.battle.winner) break;
    if (unit.hp <= 0) continue;
    const plan = planUnitAction(view.battle, unit);
    view.cardUnit = unit;
    if (plan.dest && (plan.dest.x !== unit.x || plan.dest.y !== unit.y)) {
      await moveUnit(unit, plan.dest);
    }
    if (plan.target && plan.target.hp > 0) {
      await playCombat(unit, plan.target, plan.kind);
    } else {
      unit.acted = true;
      await wait(160);
    }
    if (view.battle.winner) break;
  }
  if (view.battle.winner) { await afterAction(); return; }
  endEnemyPhase(view.battle);
  view.banner = { title: 'YOUR MOVE', sub: `Turn ${view.battle.turn} — ${view.battle.map.objective}`, enemy: false, t: 0 };
  const first = living(view.battle, 'player').find((u) => !u.acted);
  if (first) select(first);
  say(`Turn ${view.battle.turn}. Your move.`);
}

function startBattle(mapIndex, carry) {
  view.battle = createBattle(mapIndex, seed, carry);
  view.screen = 'battle';
  view.floaters = []; view.projectiles = []; view.banner = null;
  pendingMove = null; view.canUndo = false;
  clearSelection();
  view.banner = { title: view.battle.map.name.toUpperCase(), sub: view.battle.map.intro, enemy: false, t: 0 };
  const first = living(view.battle, 'player')[0];
  if (first) select(first);
  say(`${view.battle.map.name}. ${view.battle.map.objective}.`);
}

function primaryAction() {
  if (view.screen === 'title') { carryHp = null; startBattle(0, null); return; }
  if (view.screen === 'end') {
    const b = view.battle;
    if (b.winner === 'player' && b.mapIndex < 2) {
      carryHp = {};
      for (const u of b.units.filter((v) => v.side === 'player')) carryHp[u.name] = u.hp > 0 ? u.hp + 8 : 10;
      startBattle(b.mapIndex + 1, carryHp);
    } else if (b.winner === 'player') {
      carryHp = null; startBattle(0, null);
    } else {
      startBattle(b.mapIndex, carryHp);
    }
  }
}

function onClick({ px, py }) {
  if (view.showHelp) { view.showHelp = false; return; }
  const btn = buttonAt(px, py);
  if (view.screen === 'title' || view.screen === 'end') {
    const b = BUTTONS.primary;
    const yOff = view.screen === 'end' ? 14 : 0;
    if (px >= b.x && px <= b.x + b.w && py >= b.y + yOff && py <= b.y + yOff + b.h) primaryAction();
    return;
  }
  if (btn === 'help') { view.showHelp = true; return; }
  if (view.busy || view.battle.phase !== 'player') return;
  if (btn === 'endTurn') { runEnemyPhase(); return; }
  if (btn === 'undo') { undoMove(); return; }
  const tile = tileAtPixel(px, py);
  if (!tile) return;
  view.cursor = tile;
  const clicked = unitAt(view.battle, tile.x, tile.y);
  const sel = view.selected;
  if (sel && clicked && clicked.id !== sel.id && view.threatIds?.has(clicked.id)) {
    playerActOn(clicked);
    return;
  }
  if (clicked && clicked.side === 'player' && !clicked.acted) {
    if (pendingMove && clicked.id === sel?.id) { // wait after moving
      clicked.acted = true;
      pendingMove = null; view.canUndo = false;
      clearSelection();
      afterAction();
      return;
    }
    if (!pendingMove) { select(clicked); return; }
  }
  if (sel && !pendingMove) playerMoveTo(tile);
}

function onKey(key) {
  if (view.showHelp) { view.showHelp = false; return; }
  if (view.screen === 'title' || view.screen === 'end') {
    if (key === 'enter' || key === ' ') primaryAction();
    return;
  }
  if (view.busy || view.battle.phase !== 'player') return;
  const dirs = { arrowup: [0, -1], w: [0, -1], arrowdown: [0, 1], s: [0, 1], arrowleft: [-1, 0], a: [-1, 0], arrowright: [1, 0], d: [1, 0] };
  if (dirs[key]) {
    const [dx, dy] = dirs[key];
    view.cursor = {
      x: Math.max(0, Math.min(11, view.cursor.x + dx)),
      y: Math.max(0, Math.min(8, view.cursor.y + dy)),
    };
    updateHover(view.cursor);
    return;
  }
  if (key === 'enter' || key === ' ') {
    const { px, py } = tileCenter(view.cursor.x, view.cursor.y);
    onClick({ px, py });
  } else if (key === 'e') runEnemyPhase();
  else if (key === 'escape') { if (pendingMove) undoMove(); else clearSelection(); }
  else if (key === 'tab') {
    const ready = living(view.battle, 'player').filter((u) => !u.acted);
    if (ready.length && !pendingMove) {
      const idx = ready.findIndex((u) => u.id === view.selected?.id);
      select(ready[(idx + 1) % ready.length]);
    }
  } else if (key === 'h') view.showHelp = true;
}

attachInput(canvas, {
  onHover: (pos) => { if (pos) updateHover(tileAtPixel(pos.px, pos.py)); },
  onClick,
  onKey: (key, event) => { if (key === 'tab') event.preventDefault(); onKey(key); },
});

// Screenshot scenes (?shot=...) stage real battle states for the entry images.
const shot = params.get('shot');
if (shot) { setupShot(view, shot, seed, select); if (view.hover) updateHover(view.hover); }
else if (params.get('play')) startBattle(0, null);

// Exposed for headless testing and curious players.
window.__ashenBanner = { view, startBattle, select, runEnemyPhase, playerActOn, playerMoveTo };

let last = performance.now();
function frame(now) {
  const dt = shot ? 0 : Math.min(50, now - last); // screenshot scenes hold still
  last = now;
  for (const f of view.floaters) f.t += dt / 1250;
  view.floaters = view.floaters.filter((f) => f.t < 1);
  for (const p of view.projectiles) p.t += dt / 430;
  if (view.banner) {
    view.banner.t += dt / 1700;
    if (view.banner.t >= 1) view.banner = null;
  }
  // backdrop
  const grad = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  grad.addColorStop(0, '#241b12'); grad.addColorStop(1, '#17110b');
  ctx.fillStyle = grad; ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  drawBoard(ctx, view, now);
  drawPanel(ctx, view);
  drawTopBar(ctx, view);
  drawBanner(ctx, view, now);
  if (view.screen === 'title') drawTitle(ctx, view, now);
  if (view.screen === 'end') drawEndScreen(ctx, view);
  if (view.showHelp) drawHelp(ctx);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
