// Ashen Banner — the enemy commander. For each unit it searches every reachable tile and every
// target reachable from there, scoring expected damage, kills, counterattack risk, terrain and
// exposure, then picks the best plan. Clerics mend the most wounded ally; the Warlord holds his
// fort until the player is close. The same planner drives the headless AI-vs-AI balance test.

import { CLASSES } from './config.js';
import { reachableTiles, targetsFrom, strikePreview, terrainAt, living, manhattan } from './world.js';

function exposure(battle, unit, x, y) {
  // Rough danger of standing here: nearby foes who could reach this tile next phase.
  let danger = 0;
  for (const foe of living(battle, unit.side === 'player' ? 'enemy' : 'player')) {
    const reach = CLASSES[foe.cls].move + CLASSES[foe.cls].range[1];
    const d = Math.abs(foe.x - x) + Math.abs(foe.y - y);
    if (d <= reach) danger += Math.max(0, CLASSES[foe.cls].atk - CLASSES[unit.cls].def) * 0.35;
  }
  return danger;
}

export function planUnitAction(battle, unit) {
  const reach = reachableTiles(battle, unit);
  const isHealer = !!CLASSES[unit.cls].heal;
  let best = null;

  for (const node of reach.values()) {
    const terr = terrainAt(battle, node.x, node.y);
    const movedTiles = node.path.length - 1;
    const targets = targetsFrom(battle, unit, node.x, node.y);
    for (const target of targets) {
      let score;
      if (isHealer) {
        const missing = target.maxHp - target.hp;
        score = Math.min(CLASSES[unit.cls].heal, missing) * 2.2 + (target.cls === 'warlord' ? 14 : 0);
      } else {
        // Preview from the destination tile, not the unit's current tile.
        const ghost = { ...unit, x: node.x, y: node.y };
        const strike = strikePreview(battle, ghost, target, { movedTiles });
        const expected = strike.damage * (strike.hit / 100) * (1 + strike.crit / 160);
        score = expected * 2;
        if (strike.damage >= target.hp) score += 26 + target.maxHp * 0.4; // secure the kill
        if (target.cls === 'cleric' || target.cls === 'mage' || target.cls === 'archer') score += 5; // fragile, valuable
        // Counterattack risk if the target survives and can reach back.
        const [lo, hi] = CLASSES[target.cls].range;
        const dist = Math.abs(node.x - target.x) + Math.abs(node.y - target.y);
        if (!CLASSES[target.cls].heal && strike.damage < target.hp && dist >= lo && dist <= hi) {
          const counter = strikePreview(battle, target, ghost, { counter: true });
          score -= counter.damage * (counter.hit / 100) * 1.15;
          if (counter.damage >= unit.hp) score -= 30;
        }
      }
      score += terr.def * 1.6 + terr.avoid * 0.06;
      score -= exposure(battle, unit, node.x, node.y) * (unit.hp < unit.maxHp * 0.4 ? 1.6 : 0.85);
      if (!best || score > best.score) {
        best = { unit, dest: node, target, kind: isHealer ? 'heal' : 'attack', score };
      }
    }
  }
  if (best && best.score > -6) return best;

  // No worthwhile target: advance toward the nearest foe (or the most wounded ally for a
  // cleric), preferring defensible ground and stopping at striking distance, not inside it.
  const foes = living(battle, unit.side === 'player' ? 'enemy' : 'player');
  const anchor = isHealer
    ? living(battle, unit.side).sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0]
    : foes.sort((a, b) => manhattan(unit, a) - manhattan(unit, b))[0];
  if (!anchor) return { unit, dest: reach.get(`${unit.x},${unit.y}`), target: null, kind: 'wait', score: 0 };

  // The Warlord does not abandon his fort for a distant enemy.
  if (unit.cls === 'warlord' && manhattan(unit, anchor) > 6) {
    return { unit, dest: reach.get(`${unit.x},${unit.y}`), target: null, kind: 'wait', score: 0 };
  }

  let bestMove = null;
  for (const node of reach.values()) {
    const terr = terrainAt(battle, node.x, node.y);
    const d = Math.abs(node.x - anchor.x) + Math.abs(node.y - anchor.y);
    const ideal = isHealer ? 2 : CLASSES[unit.cls].range[1];
    let score = -Math.abs(d - ideal) * 3 - Math.max(0, ideal - d) * 4;
    score += terr.def * 2 + terr.avoid * 0.08;
    score -= exposure(battle, unit, node.x, node.y) * 1.35;
    if (unit.cls === 'archer' && battle.map.terrain[node.y][node.x] === 'h') score += 6;
    if (!bestMove || score > bestMove.score) bestMove = { unit, dest: node, target: null, kind: 'wait', score };
  }
  return bestMove;
}

// Plan a whole phase against a snapshot order: healers last (so they see fresh wounds),
// heavy hitters first (so kills open lanes). Main executes plans one at a time, re-planning
// each unit against the live board so earlier kills and moves are taken into account.
export function phaseOrder(battle, side) {
  return living(battle, side)
    .filter((u) => !u.acted)
    .sort((a, b) => (CLASSES[a.cls].heal ? 1 : 0) - (CLASSES[b.cls].heal ? 1 : 0)
      || CLASSES[b.cls].atk - CLASSES[a.cls].atk);
}
