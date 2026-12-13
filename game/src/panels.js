// Ashen Banner — HUD and screens: top bar with phase and objective, the side panel with turn
// order roster, unit card and combat forecast, battle log, buttons, title and victory ledger.

import { CLASSES, HOW_TO } from './config.js';
import { BOARD, PANEL, VIEW_W, VIEW_H, roundRect } from './render.js';
import { drawUnit } from './unit-art.js';
import { living, battleRating } from './world.js';

export const BUTTONS = {
  endTurn: { x: PANEL.x + 14, y: PANEL.y + PANEL.h - 58, w: 196, h: 44, label: 'END TURN  (E)' },
  undo: { x: PANEL.x + 222, y: PANEL.y + PANEL.h - 58, w: 104, h: 44, label: 'Undo move' },
  help: { x: PANEL.x + 338, y: PANEL.y + PANEL.h - 58, w: 96, h: 44, label: 'How to play' },
  primary: { x: VIEW_W / 2 - 170, y: 520, w: 340, h: 58, label: 'Begin the campaign' },
};
export const buttonAt = (px, py) => Object.entries(BUTTONS)
  .find(([, b]) => px >= b.x && px <= b.x + b.w && py >= b.y && py <= b.y + b.h)?.[0] || null;

function text(ctx, str, x, y, { size = 15, color = '#f3ead8', weight = 600, align = 'left' } = {}) {
  ctx.font = `${weight} ${size}px system-ui, sans-serif`;
  ctx.fillStyle = color; ctx.textAlign = align; ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

function wrap(ctx, str, x, y, maxW, size, color, lineH = size + 5) {
  ctx.font = `500 ${size}px system-ui, sans-serif`;
  const words = str.split(' ');
  let line = '', yy = y;
  for (const w of words) {
    if (ctx.measureText(line + w).width > maxW && line) {
      text(ctx, line.trim(), x, yy, { size, color, weight: 500 });
      line = ''; yy += lineH;
    }
    line += w + ' ';
  }
  if (line.trim()) text(ctx, line.trim(), x, yy, { size, color, weight: 500 });
  return yy + lineH;
}

export function drawTopBar(ctx, view) {
  const { battle } = view;
  const grad = ctx.createLinearGradient(0, 0, 0, 84);
  grad.addColorStop(0, '#2c2118'); grad.addColorStop(1, '#1d1610');
  ctx.fillStyle = grad; ctx.fillRect(0, 0, VIEW_W, 84);
  ctx.fillStyle = '#c9a45c'; ctx.fillRect(0, 84, VIEW_W, 2);
  text(ctx, 'ASHEN BANNER', 28, 30, { size: 27, weight: 900, color: '#f2c14e' });
  text(ctx, 'turn-based tactics', 30, 58, { size: 13, color: '#c9b48a', weight: 500 });
  text(ctx, battle.map.name, 330, 30, { size: 21, weight: 800 });
  text(ctx, `Objective: ${battle.map.objective}`, 330, 58, { size: 14, color: '#d8c9a8', weight: 500 });
  // phase pill
  const playerPhase = battle.phase === 'player';
  const label = view.screen !== 'battle' ? '' : playerPhase ? `TURN ${battle.turn} · YOUR MOVE` : `TURN ${battle.turn} · ENEMY PHASE`;
  if (label) {
    ctx.font = '800 16px system-ui, sans-serif';
    const w = ctx.measureText(label).width + 36;
    ctx.fillStyle = playerPhase ? '#1f7a8c' : '#8c2f39';
    roundRect(ctx, VIEW_W - w - 26, 18, w, 40, 20); ctx.fill();
    ctx.strokeStyle = '#f2c14e'; ctx.lineWidth = 1.6; ctx.stroke();
    text(ctx, label, VIEW_W - w / 2 - 26, 39, { size: 16, weight: 800, align: 'center', color: '#fff' });
  }
}

function drawRoster(ctx, view) {
  const { battle } = view;
  let y = PANEL.y + 16;
  text(ctx, 'TURN ORDER', PANEL.x + 14, y, { size: 13, weight: 800, color: '#c9a45c' });
  text(ctx, battle.phase === 'player' ? 'your company acts, then the enemy' : 'the enemy is moving…',
    PANEL.x + PANEL.w - 14, y, { size: 12.5, color: '#b8a888', weight: 500, align: 'right' });
  y += 22;
  const drawRow = (side, label, color) => {
    text(ctx, label, PANEL.x + 14, y + 14, { size: 13, weight: 800, color });
    let x = PANEL.x + 108;
    for (const u of battle.units.filter((v) => v.side === side)) {
      const dead = u.hp <= 0;
      ctx.fillStyle = dead ? 'rgba(60,55,50,0.6)' : u.acted && side === battle.phase ? 'rgba(90,85,75,0.55)' : 'rgba(255,244,214,0.14)';
      roundRect(ctx, x, y, 34, 30, 7); ctx.fill();
      if (view.selected?.id === u.id) { ctx.strokeStyle = '#ffe27a'; ctx.lineWidth = 2.4; ctx.stroke(); }
      drawUnit(ctx, u, x + 17, y + 13, 26, { alpha: dead ? 0.25 : 1, grey: u.acted && side === battle.phase });
      if (!dead) {
        ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(x + 3, y + 24, 28, 4);
        ctx.fillStyle = u.hp / u.maxHp > 0.4 ? '#57d95e' : '#ff5a4d';
        ctx.fillRect(x + 3, y + 24, 28 * Math.max(0, u.hp / u.maxHp), 4);
      }
      x += 39;
    }
    y += 38;
  };
  drawRow('player', 'YOURS', '#7fd4e8');
  drawRow('enemy', 'ENEMY', '#ff9a8a');
  return y;
}

function drawUnitCard(ctx, view, y) {
  const u = view.cardUnit;
  ctx.fillStyle = 'rgba(255,244,214,0.07)';
  roundRect(ctx, PANEL.x + 10, y, PANEL.w - 20, 118, 10); ctx.fill();
  ctx.strokeStyle = 'rgba(201,164,92,0.45)'; ctx.lineWidth = 1.2; ctx.stroke();
  if (!u) {
    text(ctx, 'Select a unit', PANEL.x + 24, y + 30, { size: 18, weight: 800 });
    wrap(ctx, 'Blue tiles show movement, red rings mark foes in weapon range. Hover any unit to inspect it.',
      PANEL.x + 24, y + 58, PANEL.w - 48, 13.5, '#c9b48a');
    return y + 128;
  }
  const cls = CLASSES[u.cls];
  drawUnit(ctx, u, PANEL.x + 50, y + 54, 58, {});
  text(ctx, u.name, PANEL.x + 98, y + 24, { size: 19, weight: 900, color: u.side === 'player' ? '#aee6f2' : '#ffb3a3' });
  text(ctx, `${cls.label} · ${u.side === 'player' ? 'your company' : 'enemy'}${u.acted && u.side === view.battle.phase ? ' · has acted' : ''}`,
    PANEL.x + 98, y + 47, { size: 13, color: '#c9b48a', weight: 600 });
  const range = cls.range[0] === cls.range[1] ? `${cls.range[0]}` : `${cls.range[0]}–${cls.range[1]}`;
  const stats = cls.heal
    ? `HP ${u.hp}/${u.maxHp}   Heal ${cls.heal}   Move ${cls.move}   Range ${range}   Def ${cls.def}`
    : `HP ${u.hp}/${u.maxHp}   Atk ${cls.atk}   Def ${cls.def}   Move ${cls.move}   Range ${range}   Hit ${cls.hit}%`;
  text(ctx, stats, PANEL.x + 98, y + 70, { size: 14.5, weight: 700 });
  // hp bar
  ctx.fillStyle = 'rgba(0,0,0,0.5)'; roundRect(ctx, PANEL.x + 98, y + 82, 300, 10, 5); ctx.fill();
  ctx.fillStyle = u.hp / u.maxHp > 0.4 ? '#57d95e' : '#ff5a4d';
  roundRect(ctx, PANEL.x + 98, y + 82, 300 * Math.max(0, u.hp / u.maxHp), 10, 5); ctx.fill();
  wrap(ctx, cls.blurb + (view.cardTerrain ? `  Standing on ${view.cardTerrain.name.toLowerCase()} (def ${view.cardTerrain.def >= 0 ? '+' : ''}${view.cardTerrain.def}${view.cardTerrain.avoid ? `, cover ${view.cardTerrain.avoid}%` : ''}).` : ''),
    PANEL.x + 24, y + 106, PANEL.w - 48, 12.5, '#b8a888');
  return y + 128;
}

function drawForecast(ctx, view, y) {
  const f = view.forecast;
  if (!f) return y;
  const { attacker, defender, result } = f;
  ctx.fillStyle = 'rgba(140,47,57,0.22)';
  roundRect(ctx, PANEL.x + 10, y, PANEL.w - 20, 104, 10); ctx.fill();
  ctx.strokeStyle = 'rgba(255,120,100,0.65)'; ctx.lineWidth = 1.4; ctx.stroke();
  text(ctx, 'COMBAT FORECAST', PANEL.x + 24, y + 18, { size: 12.5, weight: 800, color: '#ffb3a3' });
  text(ctx, `${attacker.name}  →  ${defender.name}`, PANEL.x + 24, y + 42, { size: 16.5, weight: 800 });
  const s = result.strike;
  text(ctx, `${s.damage} dmg · ${s.hit}% hit · ${s.crit}% crit${result.kills ? ' · LETHAL' : ''}`,
    PANEL.x + PANEL.w - 24, y + 42, { size: 15, weight: 800, align: 'right', color: result.kills ? '#ffd24d' : '#fff' });
  if (result.counter) {
    const c = result.counter;
    text(ctx, `Counter: ${c.damage} dmg · ${c.hit}% hit${result.counterKills ? ' · would kill you!' : ''}`,
      PANEL.x + 24, y + 66, { size: 14, weight: 700, color: result.counterKills ? '#ff8a7a' : '#e8dcc2' });
  } else {
    text(ctx, result.kills ? 'No counter — the blow ends it.' : 'No counterattack in reach.',
      PANEL.x + 24, y + 66, { size: 14, weight: 600, color: '#a8e6a1' });
  }
  const notes = [...s.notes].join(' · ');
  if (notes) text(ctx, notes, PANEL.x + 24, y + 88, { size: 12.5, color: '#c9b48a', weight: 500 });
  text(ctx, 'click to strike', PANEL.x + PANEL.w - 24, y + 88, { size: 12.5, color: '#ffe27a', weight: 700, align: 'right' });
  return y + 114;
}

export function drawPanel(ctx, view) {
  ctx.fillStyle = '#241b12';
  roundRect(ctx, PANEL.x, PANEL.y, PANEL.w, PANEL.h, 12); ctx.fill();
  ctx.strokeStyle = '#c9a45c'; ctx.lineWidth = 1.6; ctx.stroke();
  let y = drawRoster(ctx, view);
  y = drawUnitCard(ctx, view, y + 4);
  y = drawForecast(ctx, view, y + 2);
  // battle log (last lines that fit above the buttons)
  const logTop = y + 6, logBottom = PANEL.y + PANEL.h - 70;
  if (logBottom - logTop > 30) {
    text(ctx, 'BATTLE LOG', PANEL.x + 14, logTop + 6, { size: 12, weight: 800, color: '#c9a45c' });
    const lines = view.battle.log.slice(-Math.floor((logBottom - logTop - 18) / 19));
    lines.forEach((line, i) => {
      text(ctx, '· ' + line, PANEL.x + 14, logTop + 26 + i * 19,
        { size: 13, weight: 500, color: i === lines.length - 1 ? '#f3ead8' : '#a99a7d' });
    });
  }
  // buttons
  for (const [id, b] of Object.entries(BUTTONS)) {
    if (id === 'primary') continue;
    const enabled = id === 'endTurn' ? view.screen === 'battle' && view.battle.phase === 'player' && !view.busy
      : id === 'undo' ? !!view.canUndo : true;
    ctx.fillStyle = id === 'endTurn' && enabled ? '#b8862e' : 'rgba(255,244,214,0.10)';
    roundRect(ctx, b.x, b.y, b.w, b.h, 10); ctx.fill();
    ctx.strokeStyle = enabled ? '#f2c14e' : 'rgba(201,164,92,0.35)'; ctx.lineWidth = 1.6; ctx.stroke();
    text(ctx, b.label, b.x + b.w / 2, b.y + b.h / 2,
      { size: id === 'endTurn' ? 17 : 14.5, weight: 800, align: 'center', color: enabled ? '#fff8e6' : '#8a7c62' });
  }
}

export function drawBanner(ctx, view, time) {
  if (!view.banner) return;
  const k = Math.min(1, view.banner.t);
  const alpha = k < 0.15 ? k / 0.15 : k > 0.8 ? (1 - k) / 0.2 : 1;
  ctx.save(); ctx.globalAlpha = alpha;
  const w = 560, x = BOARD.x + BOARD.w / 2 - w / 2, y = BOARD.y + BOARD.h / 2 - 52;
  ctx.fillStyle = view.banner.enemy ? 'rgba(94,31,38,0.92)' : 'rgba(20,80,94,0.92)';
  roundRect(ctx, x, y, w, 104, 14); ctx.fill();
  ctx.strokeStyle = '#f2c14e'; ctx.lineWidth = 2.4; ctx.stroke();
  text(ctx, view.banner.title, BOARD.x + BOARD.w / 2, y + 38, { size: 36, weight: 900, align: 'center', color: '#fff' });
  text(ctx, view.banner.sub, BOARD.x + BOARD.w / 2, y + 74, { size: 16, weight: 600, align: 'center', color: '#f3ead8' });
  ctx.restore();
  void time;
}

export function drawHelp(ctx) {
  ctx.fillStyle = 'rgba(12,9,6,0.78)'; ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  const w = 720, x = VIEW_W / 2 - w / 2, y = 170;
  ctx.fillStyle = '#2a2015'; roundRect(ctx, x, y, w, 330, 16); ctx.fill();
  ctx.strokeStyle = '#c9a45c'; ctx.lineWidth = 2; ctx.stroke();
  text(ctx, 'HOW TO PLAY', VIEW_W / 2, y + 42, { size: 28, weight: 900, align: 'center', color: '#f2c14e' });
  let yy = y + 84;
  for (const line of HOW_TO) yy = wrap(ctx, '•  ' + line, x + 44, yy, w - 88, 16, '#f3ead8', 24) + 8;
  text(ctx, 'Win all three maps to finish the campaign. Click anywhere to close.',
    VIEW_W / 2, y + 292, { size: 14.5, color: '#c9b48a', align: 'center', weight: 600 });
}

export function drawTitle(ctx, view, time) {
  ctx.fillStyle = 'rgba(16,12,8,0.80)'; ctx.fillRect(0, 84, VIEW_W, VIEW_H - 84);
  const cx = VIEW_W / 2;
  text(ctx, 'ASHEN BANNER', cx, 196, { size: 84, weight: 900, align: 'center', color: '#f2c14e' });
  text(ctx, 'A turn-based tactics campaign in three battles', cx, 252, { size: 22, weight: 600, align: 'center', color: '#f3ead8' });
  text(ctx, 'Grid movement · weapon ranges · terrain that matters · an enemy that hunts your weak',
    cx, 288, { size: 16, weight: 500, align: 'center', color: '#d8c9a8' });
  // class parade
  const parade = ['knight', 'archer', 'cavalry', 'mage', 'cleric', 'spearman'];
  parade.forEach((cls, i) => {
    drawUnit(ctx, { cls, side: 'player' }, cx - 250 + i * 100, 386 + Math.sin(time / 380 + i) * 3, 74, {});
    text(ctx, CLASSES[cls].label, cx - 250 + i * 100, 448, { size: 14, weight: 700, align: 'center' });
  });
  const b = BUTTONS.primary;
  ctx.fillStyle = '#b8862e'; roundRect(ctx, b.x, b.y, b.w, b.h, 12); ctx.fill();
  ctx.strokeStyle = '#ffe27a'; ctx.lineWidth = 2.2; ctx.stroke();
  text(ctx, '▶  Begin the campaign', cx, b.y + b.h / 2, { size: 21, weight: 900, align: 'center', color: '#fff8e6' });
  text(ctx, 'Mouse or keyboard · no downloads · three maps, one warlord', cx, 622,
    { size: 14.5, color: '#c9b48a', align: 'center', weight: 500 });
  void view;
}

export function drawEndScreen(ctx, view) {
  const { battle } = view;
  const won = battle.winner === 'player';
  const campaignDone = won && battle.mapIndex === 2;
  ctx.fillStyle = 'rgba(14,10,7,0.85)'; ctx.fillRect(0, 84, VIEW_W, VIEW_H - 84);
  const cx = VIEW_W / 2;
  const title = campaignDone ? 'THE VALE IS FREE' : won ? 'VICTORY' : 'DEFEAT';
  text(ctx, title, cx, 176, { size: 68, weight: 900, align: 'center', color: won ? '#f2c14e' : '#ff8a7a' });
  text(ctx, won ? `${battle.map.name} — ${battle.map.objective.toLowerCase()}: done.` : 'Your company has fallen. The banner can rise again.',
    cx, 226, { size: 18, weight: 600, align: 'center' });
  if (won) {
    const stars = battleRating(battle);
    text(ctx, '★'.repeat(stars) + '☆'.repeat(3 - stars), cx, 272, { size: 42, align: 'center', color: '#ffd24d' });
  }
  // ledger
  const w = 560, x = cx - w / 2, y = 306;
  ctx.fillStyle = 'rgba(42,32,21,0.96)'; roundRect(ctx, x, y, w, 178, 14); ctx.fill();
  ctx.strokeStyle = '#c9a45c'; ctx.lineWidth = 1.8; ctx.stroke();
  text(ctx, 'BATTLE LEDGER', cx, y + 28, { size: 15, weight: 800, align: 'center', color: '#c9a45c' });
  const survivors = living(battle, 'player');
  const mvp = [...battle.units].filter((u) => u.side === 'player')
    .sort((a, b) => b.damageDealt + b.kills * 12 - (a.damageDealt + a.kills * 12))[0];
  const rows = [
    ['Turns taken', String(battle.turn)],
    ['Foes felled', `${battle.stats.enemyLost} of ${battle.units.filter((u) => u.side === 'enemy').length}`],
    ['Company standing', `${survivors.length} of ${battle.units.filter((u) => u.side === 'player').length}`],
    ['Damage dealt / healing', `${battle.stats.damageDealt} / ${battle.stats.healingDone}`],
    ['Most valuable', mvp ? `${mvp.name} (${mvp.kills} kills, ${mvp.damageDealt} dmg)` : '—'],
  ];
  rows.forEach(([k, v], i) => {
    text(ctx, k, x + 36, y + 62 + i * 24, { size: 15.5, weight: 600, color: '#c9b48a' });
    text(ctx, v, x + w - 36, y + 62 + i * 24, { size: 15.5, weight: 800, align: 'right' });
  });
  const b = BUTTONS.primary;
  const label = campaignDone ? '↻  Play the campaign again' : won ? `▶  Next: ${['', 'II. The Sunken Ford', 'III. The Ashen Keep'][battle.mapIndex + 1]}` : '↻  Retry this battle';
  ctx.fillStyle = '#b8862e'; roundRect(ctx, b.x, b.y + 14, b.w, b.h, 12); ctx.fill();
  ctx.strokeStyle = '#ffe27a'; ctx.lineWidth = 2.2; ctx.stroke();
  text(ctx, label, cx, b.y + 14 + b.h / 2, { size: 20, weight: 900, align: 'center', color: '#fff8e6' });
}
