// Ashen Banner — battle state and rules: movement ranges, pathfinding, combat forecasts,
// damage resolution, healing, fort recovery and win/lose. Pure logic, no DOM: the same code
// drives the browser game, the enemy AI's planning, and the headless battle simulation in tests.

import { COLS, ROWS, TERRAIN, CLASSES, MAPS } from './config.js';
import { makeRandom } from './random.js';

let nextId = 1;

export function createBattle(mapIndex, seed = 1, carryHp = null) {
  const map = MAPS[mapIndex];
  const units = [];
  const add = (side) => ([cls, name, x, y]) => {
    const base = CLASSES[cls];
    const carried = carryHp && side === 'player' ? carryHp[name] : null;
    units.push({
      id: nextId++, side, cls, name, x, y,
      hp: carried != null ? Math.max(1, Math.min(base.hp, carried)) : base.hp,
      maxHp: base.hp, acted: false, movedTiles: 0, kills: 0, damageDealt: 0,
    });
  };
  map.player.forEach(add('player'));
  map.enemy.forEach(add('enemy'));
  return {
    mapIndex, map, units, turn: 1, phase: 'player',
    rng: makeRandom(seed * 7919 + mapIndex * 104729 + 13),
    log: [`${map.name} — ${map.objective}.`],
    stats: { playerLost: 0, enemyLost: 0, damageDealt: 0, healingDone: 0 },
    winner: null,
  };
}

export const inBounds = (x, y) => x >= 0 && y >= 0 && x < COLS && y < ROWS;
export const terrainAt = (battle, x, y) => TERRAIN[battle.map.terrain[y][x]];
export const unitAt = (battle, x, y) => battle.units.find((u) => u.hp > 0 && u.x === x && u.y === y) || null;
export const living = (battle, side) => battle.units.filter((u) => u.hp > 0 && (!side || u.side === side));
export const manhattan = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);

// Weapon reach from a tile: archers on high ground shoot one tile farther.
export function weaponRange(battle, unit, x = unit.x, y = unit.y) {
  const [lo, hi] = CLASSES[unit.cls].range;
  const bonus = unit.cls === 'archer' && battle.map.terrain[y][x] === 'h' ? 1 : 0;
  return [lo, hi + bonus];
}

export function inWeaponRange(battle, unit, fromX, fromY, target) {
  const [lo, hi] = weaponRange(battle, unit, fromX, fromY);
  const d = Math.abs(fromX - target.x) + Math.abs(fromY - target.y);
  return d >= lo && d <= hi;
}

// Dijkstra over terrain costs. Enemy-occupied tiles block passage; allied tiles may be
// passed through but not stopped on. Returns Map<"x,y", {x, y, cost, path:[{x,y}...]}>.
export function reachableTiles(battle, unit) {
  const budget = CLASSES[unit.cls].move;
  const key = (x, y) => `${x},${y}`;
  const best = new Map([[key(unit.x, unit.y), { x: unit.x, y: unit.y, cost: 0, path: [{ x: unit.x, y: unit.y }] }]]);
  const queue = [best.get(key(unit.x, unit.y))];
  while (queue.length) {
    queue.sort((a, b) => a.cost - b.cost);
    const cur = queue.shift();
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const x = cur.x + dx, y = cur.y + dy;
      if (!inBounds(x, y)) continue;
      const terr = terrainAt(battle, x, y);
      if (terr.cost >= 99) continue;
      const occupant = unitAt(battle, x, y);
      if (occupant && occupant.side !== unit.side) continue;
      const cost = cur.cost + terr.cost;
      if (cost > budget) continue;
      const prev = best.get(key(x, y));
      if (!prev || cost < prev.cost) {
        const node = { x, y, cost, path: [...cur.path, { x, y }] };
        best.set(key(x, y), node);
        queue.push(node);
      }
    }
  }
  // Cannot end the move standing on another unit.
  for (const [k, node] of best) {
    const occupant = unitAt(battle, node.x, node.y);
    if (occupant && occupant.id !== unit.id) best.delete(k);
  }
  return best;
}

// Every foe this unit could strike after moving (used for the red threat overlay), and
// every wounded ally a cleric could mend.
export function targetsFrom(battle, unit, x, y) {
  const isHealer = !!CLASSES[unit.cls].heal;
  return living(battle).filter((t) => {
    if (t.id === unit.id) return false;
    if (isHealer ? t.side !== unit.side || t.hp >= t.maxHp : t.side === unit.side) return false;
    return inWeaponRange(battle, unit, x, y, t);
  });
}

export function threatTiles(battle, unit, reach) {
  const foes = new Set();
  for (const node of reach.values()) {
    for (const t of targetsFrom(battle, unit, node.x, node.y)) foes.add(t.id);
  }
  return foes;
}

// One strike's numbers, before dice: damage if it lands, hit chance, crit chance, and why.
export function strikePreview(battle, attacker, defender, opts = {}) {
  const a = CLASSES[attacker.cls], d = CLASSES[defender.cls];
  const dTerr = terrainAt(battle, defender.x, defender.y);
  const aTerr = terrainAt(battle, attacker.x, attacker.y);
  let atk = a.atk;
  const notes = [];
  if (attacker.cls === 'cavalry' && (opts.movedTiles ?? attacker.movedTiles) >= 2) {
    const bonus = Math.floor((opts.movedTiles ?? attacker.movedTiles) / 2);
    atk += bonus; notes.push(`charge +${bonus}`);
  }
  if (opts.counter && attacker.cls === 'spearman' && defender.cls === 'cavalry') {
    atk += 4; notes.push('brace vs cavalry +4');
  }
  if (battle.map.terrain[attacker.y][attacker.x] === 'h') { atk += 1; notes.push('high ground +1'); }
  let armour = d.def + dTerr.def;
  if (attacker.cls === 'mage') { armour = Math.floor(armour / 2); notes.push('magic halves armour'); }
  const damage = Math.max(1, atk - armour);
  const hit = Math.max(35, Math.min(100, a.hit - dTerr.avoid));
  if (dTerr.avoid > 0) notes.push(`${dTerr.name.toLowerCase()} cover -${dTerr.avoid}%`);
  if (dTerr.avoid < 0) notes.push('exposed in the shallows');
  void aTerr;
  return { damage, hit, crit: a.crit, notes };
}

// Full forecast for the panel: the strike, the counterattack if the defender can reach back,
// and whether either blow is lethal. This is what the player sees before committing.
export function combatForecast(battle, attacker, defender, movedTiles = attacker.movedTiles) {
  const strike = strikePreview(battle, attacker, defender, { movedTiles });
  let counter = null;
  if (defender.hp - strike.damage > 0 && !CLASSES[defender.cls].heal &&
      inWeaponRange(battle, defender, defender.x, defender.y, attacker)) {
    counter = strikePreview(battle, defender, attacker, { counter: true });
  }
  return {
    strike, counter,
    kills: strike.damage >= defender.hp,
    counterKills: !!counter && counter.damage >= attacker.hp,
  };
}

// Resolve one attack with dice. Returns an event list the renderer animates:
// [{type:'strike'|'counter'|'miss'|'crit'|'death', attackerId, defenderId, damage, ...}]
export function resolveAttack(battle, attacker, defender, movedTiles = attacker.movedTiles) {
  const events = [];
  const roll = (preview, from, to, kind) => {
    if (battle.rng() * 100 >= preview.hit) {
      events.push({ type: 'miss', kind, attackerId: from.id, defenderId: to.id, damage: 0,
                    reason: terrainAt(battle, to.x, to.y).avoid > 0 ? 'cover!' : 'miss!' });
      return;
    }
    const crit = battle.rng() * 100 < preview.crit;
    const damage = crit ? Math.round(preview.damage * 1.6) : preview.damage;
    to.hp = Math.max(0, to.hp - damage);
    from.damageDealt += damage;
    if (from.side === 'player') battle.stats.damageDealt += damage;
    events.push({ type: crit ? 'crit' : kind, kind, attackerId: from.id, defenderId: to.id, damage });
    if (to.hp <= 0) {
      from.kills += 1;
      battle.stats[to.side === 'player' ? 'playerLost' : 'enemyLost'] += 1;
      events.push({ type: 'death', attackerId: from.id, defenderId: to.id, damage: 0 });
    }
  };
  roll(strikePreview(battle, attacker, defender, { movedTiles }), attacker, defender, 'strike');
  if (defender.hp > 0 && !CLASSES[defender.cls].heal &&
      inWeaponRange(battle, defender, defender.x, defender.y, attacker)) {
    roll(strikePreview(battle, defender, attacker, { counter: true }), defender, attacker, 'counter');
  }
  const aName = attacker.name, dName = defender.name;
  for (const e of events) {
    if (e.type === 'miss') battle.log.push(`${e.kind === 'counter' ? dName : aName} missed (${e.reason}).`);
    else if (e.type === 'death') battle.log.push(`${e.defenderId === defender.id ? dName : aName} has fallen!`);
    else battle.log.push(`${e.kind === 'counter' ? dName : aName} hits for ${e.damage}${e.type === 'crit' ? ' — critical!' : ''}.`);
  }
  checkWinner(battle);
  return events;
}

export function resolveHeal(battle, healer, ally) {
  const amount = Math.min(CLASSES[healer.cls].heal, ally.maxHp - ally.hp);
  ally.hp += amount;
  if (healer.side === 'player') battle.stats.healingDone += amount;
  battle.log.push(`${healer.name} mends ${ally.name} for ${amount} HP.`);
  return [{ type: 'heal', attackerId: healer.id, defenderId: ally.id, damage: -amount }];
}

export function checkWinner(battle) {
  if (living(battle, 'enemy').length === 0) battle.winner = 'player';
  else if (living(battle, 'player').length === 0) battle.winner = 'enemy';
  return battle.winner;
}

// Start-of-phase upkeep: fort recovery, then refresh the acting side.
export function beginPhase(battle, side) {
  battle.phase = side;
  if (side === 'player') battle.turn += 0; // turn increments when the enemy phase ends
  for (const u of living(battle, side)) {
    u.acted = false; u.movedTiles = 0;
    const terr = terrainAt(battle, u.x, u.y);
    if (terr.heals && u.hp < u.maxHp) {
      const healed = Math.min(terr.heals, u.maxHp - u.hp);
      u.hp += healed;
      battle.log.push(`${u.name} recovers ${healed} HP on the fort.`);
    }
  }
}

export function endEnemyPhase(battle) {
  battle.turn += 1;
  beginPhase(battle, 'player');
}

export function battleRating(battle) {
  const lost = battle.stats.playerLost;
  if (battle.winner !== 'player') return 0;
  if (lost === 0 && battle.turn <= 7) return 3;
  if (lost <= 1) return 2;
  return 1;
}
