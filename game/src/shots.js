// Ashen Banner — staged scenes for the entry screenshots (?shot=start|play|battle|end).
// Each scene is a real battle state rendered by the game's own code: units repositioned
// mid-fight, a selection with its movement range and forecast, an enemy phase with damage
// numbers in the air, and the victory ledger after the Warlord falls.

import { createBattle, unitAt } from './world.js';
import { tileCenter } from './render.js';

function place(battle, name, x, y, hp) {
  const u = battle.units.find((v) => v.name === name && v.hp > 0);
  if (u) { u.x = x; u.y = y; if (hp != null) u.hp = hp; }
  return u;
}

export function setupShot(view, shot, seed, select) {
  if (shot === 'start') {
    view.battle = createBattle(0, seed);
    view.screen = 'title';
    return;
  }
  if (shot === 'play') {
    // Turn 3 at the bridge: cavalry selected, movement range out, forecast on the brute.
    const b = createBattle(0, seed);
    b.turn = 3;
    place(b, 'Ser Branna', 6, 3, 24);
    place(b, 'Tomas', 5, 4, 26);
    place(b, 'Wren', 4, 5, 27);
    place(b, 'Isolde', 3, 2, 21);
    place(b, 'Caspian', 4, 3, 17);
    place(b, 'Mother Yara', 3, 4, 22);
    const foes = b.units.filter((u) => u.side === 'enemy');
    const spots = [[8, 3, 19], [8, 4, 32], [9, 2, 22], [7, 5, 29], [9, 4, 20], [10, 4, 22], [11, 6, 26]];
    foes.forEach((u, i) => { u.x = spots[i][0]; u.y = spots[i][1]; u.hp = spots[i][2]; });
    b.log = [
      'Vale Crossing — rout the raiders holding the bridge.',
      'Isolde hits for 8. Raider has fallen back to the bank.',
      'Ser Branna holds the bridge (fort-grade cover).',
      'Wren can charge Odo the Ox — forecast shown.',
    ];
    view.battle = b;
    view.screen = 'battle';
    const wren = b.units.find((u) => u.name === 'Wren');
    select(wren);
    const brute = foes[3];
    view.hover = { x: brute.x, y: brute.y };
    view.cardUnit = brute;
    return;
  }
  if (shot === 'battle') {
    // Enemy phase on map II: arrows in flight, a crit, a miss into pinewood cover, a heal.
    const b = createBattle(1, seed);
    b.turn = 4;
    b.phase = 'enemy';
    place(b, 'Ser Branna', 6, 4, 18);
    place(b, 'Tomas', 5, 3, 21);
    place(b, 'Wren', 7, 5, 14);
    place(b, 'Isolde', 5, 1, 21);
    place(b, 'Caspian', 4, 4, 12);
    place(b, 'Mother Yara', 5, 5, 22);
    const foes = b.units.filter((u) => u.side === 'enemy');
    const spots = [[9, 1, 13], [8, 7, 21], [7, 4, 26], [8, 3, 22], [9, 6, 27], [10, 2, 20], [11, 4, 22]];
    foes.forEach((u, i) => { u.x = spots[i][0]; u.y = spots[i][1]; u.hp = spots[i][2]; });
    b.log = [
      'The Sunken Ford — break the ambush in the pinewood.',
      'Ambusher hits Wren for 9 — critical!',
      'Hexer missed Caspian (pinewood cover!).',
      'Mother Yara mends Ser Branna for 12 HP.',
      'Enemy phase: the ambushers close in…',
    ];
    view.battle = b;
    view.screen = 'battle';
    const archer = foes[0], wren = b.units.find((u) => u.name === 'Wren');
    const a = tileCenter(archer.x, archer.y), c = tileCenter(wren.x, wren.y);
    view.projectiles = [{ kind: 'arrow', x1: a.px, y1: a.py - 18, x2: c.px, y2: c.py - 10, arc: 46, t: 0.55 }];
    const knight = tileCenter(6, 4), mage = tileCenter(4, 4);
    view.floaters = [
      { text: '-14 CRIT!', x: c.px, y: c.py - 44, color: '#ffd24d', size: 30, t: 0.25 },
      { text: 'cover!', x: mage.px, y: mage.py - 44, color: '#cfe8ff', size: 24, t: 0.4 },
      { text: '+12', x: knight.px, y: knight.py - 44, color: '#7dff8a', size: 26, t: 0.15 },
    ];
    view.cardUnit = b.units.find((u) => u.name === 'Ser Branna');
    return;
  }
  if (shot === 'end') {
    const b = createBattle(2, seed);
    b.turn = 8;
    b.winner = 'player';
    b.stats = { playerLost: 1, enemyLost: 6, damageDealt: 214, healingDone: 36 };
    place(b, 'Ser Branna', 8, 4, 16);
    place(b, 'Tomas', 7, 3, 19);
    place(b, 'Wren', 9, 5, 22);
    place(b, 'Isolde', 6, 2, 21);
    place(b, 'Caspian', 6, 6, 9);
    const yara = b.units.find((u) => u.name === 'Mother Yara');
    yara.hp = 0;
    for (const u of b.units.filter((v) => v.side === 'enemy')) u.hp = 0;
    const wren = b.units.find((u) => u.name === 'Wren');
    wren.kills = 3; wren.damageDealt = 68;
    const branna = b.units.find((u) => u.name === 'Ser Branna');
    branna.kills = 2; branna.damageDealt = 54;
    b.log = ['The Ashen Warlord has fallen!', 'The vale is free.'];
    view.battle = b;
    view.screen = 'end';
    void unitAt;
  }
}
