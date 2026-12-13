// Ashen Banner — board rendering: painted terrain tiles, movement/attack overlays that never
// hide the board, units with health bars, path preview, projectiles and floating damage numbers.

import { COLS, ROWS } from './config.js';
import { tileHash } from './random.js';
import { drawUnit } from './unit-art.js';

export const VIEW_W = 1280;
export const VIEW_H = 720;
export const BOARD = { x: 26, y: 96, tile: 62 };
BOARD.w = COLS * BOARD.tile;
BOARD.h = ROWS * BOARD.tile;
export const PANEL = { x: BOARD.x + BOARD.w + 18, y: 96, w: VIEW_W - (BOARD.x + BOARD.w + 18) - 22, h: BOARD.h };

export const tileCenter = (x, y) => ({
  px: BOARD.x + x * BOARD.tile + BOARD.tile / 2,
  py: BOARD.y + y * BOARD.tile + BOARD.tile / 2,
});
export function tileAtPixel(px, py) {
  const x = Math.floor((px - BOARD.x) / BOARD.tile);
  const y = Math.floor((py - BOARD.y) / BOARD.tile);
  return x >= 0 && y >= 0 && x < COLS && y < ROWS ? { x, y } : null;
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
export { roundRect };

function drawTerrainTile(ctx, ch, x, y, time) {
  const px = BOARD.x + x * BOARD.tile, py = BOARD.y + y * BOARD.tile, t = BOARD.tile;
  const h1 = tileHash(x, y, 1), h2 = tileHash(x, y, 2);
  // base meadow with checker variation
  const base = (x + y) % 2 === 0 ? '#79a85b' : '#71a052';
  ctx.fillStyle = ch === 'w' || ch === 's' ? '#3d7ea6' : ch === 'r' || ch === 'b' ? '#b39b72' : base;
  ctx.fillRect(px, py, t, t);
  if (ch === '.' || ch === 'f' || ch === 'h') {
    ctx.fillStyle = 'rgba(255,255,220,0.10)';
    ctx.fillRect(px, py, t, t * 0.32);
    // grass tufts
    ctx.strokeStyle = 'rgba(52,96,44,0.55)'; ctx.lineWidth = 1.6; ctx.lineCap = 'round';
    for (let i = 0; i < 3; i++) {
      const gx = px + 8 + tileHash(x, y, 10 + i) * (t - 16);
      const gy = py + 12 + tileHash(x, y, 20 + i) * (t - 20);
      ctx.beginPath();
      ctx.moveTo(gx, gy); ctx.lineTo(gx - 2.5, gy - 6);
      ctx.moveTo(gx + 3, gy); ctx.lineTo(gx + 4, gy - 7);
      ctx.stroke();
    }
    if (h1 > 0.86) { // wildflowers
      ctx.fillStyle = h2 > 0.5 ? '#ffd9e8' : '#fff3b0';
      for (let i = 0; i < 4; i++) {
        ctx.beginPath();
        ctx.arc(px + 10 + tileHash(x, y, 30 + i) * (t - 20), py + 10 + tileHash(x, y, 40 + i) * (t - 20), 2.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
  if (ch === 'w' || ch === 's') {
    ctx.fillStyle = ch === 's' ? 'rgba(190,220,200,0.35)' : 'rgba(120,190,230,0.25)';
    ctx.fillRect(px, py, t, t * 0.4);
    ctx.strokeStyle = 'rgba(230,248,255,0.75)'; ctx.lineWidth = 2; ctx.lineCap = 'round';
    for (let i = 0; i < 3; i++) {
      const wy = py + 12 + i * 18 + Math.sin(time / 700 + x + i) * 2;
      const wx = px + 8 + ((tileHash(x, y, 50 + i) * 20 + time / 90) % 26);
      ctx.beginPath(); ctx.moveTo(wx, wy); ctx.quadraticCurveTo(wx + 7, wy - 3.5, wx + 14, wy); ctx.stroke();
    }
    if (ch === 's') { // stepping stones
      ctx.fillStyle = '#9aa39b';
      for (let i = 0; i < 3; i++) {
        ctx.beginPath();
        ctx.ellipse(px + 14 + i * 17, py + 18 + (i % 2) * 22, 8, 5.5, 0.3, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
  if (ch === 'b') { // stone bridge planks + rails
    ctx.fillStyle = '#a08b66'; ctx.fillRect(px, py + 4, t, t - 8);
    ctx.strokeStyle = 'rgba(90,72,48,0.8)'; ctx.lineWidth = 2;
    for (let i = 1; i < 4; i++) { ctx.beginPath(); ctx.moveTo(px + i * t / 4, py + 5); ctx.lineTo(px + i * t / 4, py + t - 5); ctx.stroke(); }
    ctx.fillStyle = '#7d6a4c';
    ctx.fillRect(px, py + 2, t, 5); ctx.fillRect(px, py + t - 7, t, 5);
  }
  if (ch === 'r') { // ash road
    ctx.fillStyle = 'rgba(150,128,96,0.7)';
    ctx.fillRect(px, py + t * 0.22, t, t * 0.56);
    ctx.fillStyle = 'rgba(90,76,58,0.5)';
    for (let i = 0; i < 4; i++) {
      ctx.beginPath();
      ctx.ellipse(px + 8 + tileHash(x, y, 60 + i) * (t - 16), py + t * (0.3 + tileHash(x, y, 70 + i) * 0.4), 4.5, 3, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  if (ch === 'h') { // hill mound
    ctx.fillStyle = '#8fae5e';
    ctx.beginPath(); ctx.ellipse(px + t / 2, py + t * 0.62, t * 0.44, t * 0.3, 0, Math.PI, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#a8c276';
    ctx.beginPath(); ctx.ellipse(px + t / 2, py + t * 0.5, t * 0.3, t * 0.2, 0, Math.PI, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#8d9299';
    ctx.beginPath(); ctx.ellipse(px + t * 0.72, py + t * 0.66, 7, 5, 0.4, 0, Math.PI * 2); ctx.fill();
  }
  if (ch === 'f') { // pine trees
    const trees = [[0.3, 0.62, 1], [0.68, 0.5, 0.85], [0.5, 0.8, 0.7]];
    for (const [tx, ty, ts] of trees) {
      const cx = px + t * tx, cy = py + t * ty, s = t * 0.34 * ts;
      ctx.fillStyle = 'rgba(30,50,30,0.3)';
      ctx.beginPath(); ctx.ellipse(cx, cy + s * 0.32, s * 0.5, s * 0.16, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#6b3f24'; ctx.fillRect(cx - 2.5, cy, 5, s * 0.34);
      for (let i = 0; i < 3; i++) {
        ctx.fillStyle = ['#2e6b3e', '#35804a', '#3f9655'][i];
        const w = s * (1.05 - i * 0.26), top = cy - s * (0.35 + i * 0.42);
        ctx.beginPath();
        ctx.moveTo(cx - w / 2, top + s * 0.55); ctx.lineTo(cx, top); ctx.lineTo(cx + w / 2, top + s * 0.55);
        ctx.closePath(); ctx.fill();
      }
    }
  }
  if (ch === 'F') { // old fort: stone platform, corner towers, banner
    ctx.fillStyle = '#9aa0a3'; ctx.fillRect(px + 3, py + 3, t - 6, t - 6);
    ctx.fillStyle = '#b4babd'; ctx.fillRect(px + 8, py + 8, t - 16, t - 16);
    ctx.strokeStyle = 'rgba(90,96,100,0.7)'; ctx.lineWidth = 1.5;
    ctx.strokeRect(px + 8.5, py + 8.5, t - 17, t - 17);
    ctx.beginPath(); ctx.moveTo(px + t / 2, py + 8); ctx.lineTo(px + t / 2, py + t - 8); ctx.stroke();
    for (const [cx, cy] of [[px + 9, py + 9], [px + t - 9, py + 9], [px + 9, py + t - 9], [px + t - 9, py + t - 9]]) {
      ctx.fillStyle = '#7e868b';
      ctx.beginPath(); ctx.arc(cx, cy, 7.5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#a7adb1';
      ctx.beginPath(); ctx.arc(cx, cy, 4.5, 0, Math.PI * 2); ctx.fill();
    }
    ctx.strokeStyle = '#5a3a22'; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(px + t - 12, py + 6); ctx.lineTo(px + t - 12, py + 26); ctx.stroke();
    ctx.fillStyle = '#8c2f39';
    const wave = Math.sin(time / 300 + x) * 2;
    ctx.beginPath();
    ctx.moveTo(px + t - 12, py + 6); ctx.lineTo(px + t + 1, py + 10 + wave); ctx.lineTo(px + t - 12, py + 15);
    ctx.closePath(); ctx.fill();
  }
  ctx.strokeStyle = 'rgba(38,58,34,0.28)'; ctx.lineWidth = 1;
  ctx.strokeRect(px + 0.5, py + 0.5, t - 1, t - 1);
}

function drawOverlays(ctx, view, time) {
  const { battle, selected, reach, hover, cursor, previewPath, threatIds } = view;
  const t = BOARD.tile;
  if (selected && reach) {
    // movement range: translucent blue with a bright rim, board still readable beneath
    for (const node of reach.values()) {
      const px = BOARD.x + node.x * t, py = BOARD.y + node.y * t;
      ctx.fillStyle = 'rgba(70,150,255,0.25)';
      ctx.fillRect(px + 1.5, py + 1.5, t - 3, t - 3);
      ctx.strokeStyle = 'rgba(150,205,255,0.85)'; ctx.lineWidth = 1.6;
      ctx.strokeRect(px + 2, py + 2, t - 4, t - 4);
    }
    // foes in weapon range after moving: red corner brackets + pulsing ring
    for (const u of battle.units) {
      if (u.hp <= 0 || !threatIds?.has(u.id)) continue;
      const { px, py } = tileCenter(u.x, u.y);
      const pulse = 3 + Math.sin(time / 180) * 1.6;
      ctx.strokeStyle = 'rgba(255,70,55,0.95)'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(px, py, t * 0.44 + pulse, 0, Math.PI * 2); ctx.stroke();
    }
    const sel = tileCenter(selected.x, selected.y);
    ctx.strokeStyle = '#ffe27a'; ctx.lineWidth = 3.5;
    ctx.beginPath(); ctx.arc(sel.px, sel.py, t * 0.46, 0, Math.PI * 2); ctx.stroke();
  }
  if (previewPath && previewPath.length > 1) {
    ctx.strokeStyle = 'rgba(255,240,170,0.95)'; ctx.lineWidth = 4; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.setLineDash([1, 9]);
    ctx.beginPath();
    previewPath.forEach((p, i) => {
      const { px, py } = tileCenter(p.x, p.y);
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    });
    ctx.stroke(); ctx.setLineDash([]);
    const end = tileCenter(previewPath[previewPath.length - 1].x, previewPath[previewPath.length - 1].y);
    ctx.fillStyle = '#ffe27a';
    ctx.beginPath(); ctx.arc(end.px, end.py, 6, 0, Math.PI * 2); ctx.fill();
  }
  const focus = hover || cursor;
  if (focus) {
    const px = BOARD.x + focus.x * t, py = BOARD.y + focus.y * t;
    ctx.strokeStyle = 'rgba(255,255,255,0.95)'; ctx.lineWidth = 2.6;
    const c = 13;
    for (const [cx, cy, dx, dy] of [[px, py, 1, 1], [px + t, py, -1, 1], [px, py + t, 1, -1], [px + t, py + t, -1, -1]]) {
      ctx.beginPath();
      ctx.moveTo(cx + dx * 3, cy + dy * c); ctx.lineTo(cx + dx * 3, cy + dy * 3); ctx.lineTo(cx + dx * c, cy + dy * 3);
      ctx.stroke();
    }
  }
}

function drawHealthBar(ctx, unit, px, py) {
  const w = 44, h = 7, x = px - w / 2, y = py + 24;
  ctx.fillStyle = 'rgba(15,20,15,0.72)';
  roundRect(ctx, x - 1.5, y - 1.5, w + 3, h + 3, 3); ctx.fill();
  const frac = Math.max(0, unit.hp / unit.maxHp);
  ctx.fillStyle = frac > 0.55 ? '#57d95e' : frac > 0.28 ? '#ffc94d' : '#ff5a4d';
  if (frac > 0) { roundRect(ctx, x, y, w * frac, h, 2.5); ctx.fill(); }
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 10px system-ui, sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(String(unit.hp), px, y + h / 2 + 0.5);
}

export function drawBoard(ctx, view, time) {
  const { battle } = view;
  // board frame
  ctx.fillStyle = '#24351f';
  roundRect(ctx, BOARD.x - 8, BOARD.y - 8, BOARD.w + 16, BOARD.h + 16, 12); ctx.fill();
  ctx.strokeStyle = '#c9a45c'; ctx.lineWidth = 2;
  roundRect(ctx, BOARD.x - 8, BOARD.y - 8, BOARD.w + 16, BOARD.h + 16, 12); ctx.stroke();
  for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) drawTerrainTile(ctx, battle.map.terrain[y][x], x, y, time);
  drawOverlays(ctx, view, time);

  const anim = view.anim; // {unitId, px, py} while a unit slides between tiles
  const sorted = [...battle.units].filter((u) => u.hp > 0).sort((a, b) => a.y - b.y);
  for (const u of sorted) {
    let { px, py } = tileCenter(u.x, u.y);
    if (anim && anim.unitId === u.id) { px = anim.px; py = anim.py; }
    const done = u.side === 'player' && u.acted && battle.phase === 'player';
    drawUnit(ctx, u, px, py - 4, 54, { grey: done, bob: view.screen === 'battle' ? time / 420 + u.id * 1.7 : 0 });
    drawHealthBar(ctx, u, px, py);
    if (u.side === 'player' && !u.acted && battle.phase === 'player' && view.screen === 'battle') {
      // ready pip
      ctx.fillStyle = '#ffe27a';
      ctx.beginPath(); ctx.arc(px + 22, py - 30 + Math.sin(time / 260 + u.id) * 2, 4.5, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(120,80,0,0.8)'; ctx.lineWidth = 1.4; ctx.stroke();
    }
  }

  // projectiles (arrows, ember bolts, healing motes)
  for (const p of view.projectiles) {
    const k = Math.min(1, p.t);
    const px = p.x1 + (p.x2 - p.x1) * k;
    const py = p.y1 + (p.y2 - p.y1) * k - Math.sin(k * Math.PI) * p.arc;
    if (p.kind === 'arrow') {
      const ang = Math.atan2(p.y2 - p.y1, p.x2 - p.x1);
      ctx.strokeStyle = '#5a3a22'; ctx.lineWidth = 3; ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(px - Math.cos(ang) * 13, py - Math.sin(ang) * 13);
      ctx.lineTo(px + Math.cos(ang) * 13, py + Math.sin(ang) * 13);
      ctx.stroke();
      ctx.fillStyle = '#e8e3d9';
      ctx.beginPath(); ctx.arc(px + Math.cos(ang) * 14, py + Math.sin(ang) * 14, 3, 0, Math.PI * 2); ctx.fill();
    } else {
      const color = p.kind === 'heal' ? 'rgba(140,255,170,' : 'rgba(255,150,60,';
      const glow = ctx.createRadialGradient(px, py, 1, px, py, 20);
      glow.addColorStop(0, color + '0.95)'); glow.addColorStop(1, color + '0)');
      ctx.fillStyle = glow;
      ctx.beginPath(); ctx.arc(px, py, 20, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fff2d9';
      ctx.beginPath(); ctx.arc(px, py, 4.5, 0, Math.PI * 2); ctx.fill();
    }
  }

  // floating combat text
  for (const f of view.floaters) {
    const k = Math.min(1, f.t);
    ctx.globalAlpha = 1 - k * k;
    ctx.font = `900 ${f.size || 26}px system-ui, sans-serif`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.lineWidth = 5; ctx.strokeStyle = 'rgba(20,16,10,0.85)';
    const fy = f.y - k * 52;
    ctx.strokeText(f.text, f.x, fy);
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, f.x, fy);
    ctx.globalAlpha = 1;
  }
}
