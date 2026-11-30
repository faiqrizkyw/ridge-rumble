// Ridge Rumble — screenshot poses. ?shot=super|break|finish|faceoff sets
// the match into one fixed, readable moment so the maker's screenshots
// tell the story: the super, the ridge breaking, the finish, the
// face-off with the full move list. The old poses stay for reference.
// Nothing here is used by normal play; it only poses the scene.

import { MOVES } from './config.js';

export function applyShot(match, shot) {
  if (!shot) return false;
  const { p1, p2 } = match;
  if (shot === 'start') {
    match.phase = 'title';
    return true;
  }
  if (shot === 'fight') {
    match.phase = 'fight';
    match.banner = null;
    // Close together: Mira's kick lands on Kibo, sparks at the contact.
    p1.x = 555; p2.x = 705;
    p1.hp = 72; p2.hp = 55;
    p1.meter = 62; p2.meter = 40;
    p1.roundsWon = 1; p2.roundsWon = 0;
    match.timeLeft = 41;
    // P2 mid-kick, P1 reeling from the hit, sparks at the contact point.
    p2.startAttack('kick');
    p2.attack.t = p2.attack.move.startup + 1;
    p1.state = 'hit'; p1.stateT = 4; p1.flashT = 5;
    match.sparks.flash(615, 485, '#ffd166');
    match.sparks.burst(615, 485, '#ffffff', 10, 5);
    match.frozen = true;
    return true;
  }
  if (shot === 'special') {
    match.phase = 'fight';
    match.banner = null;
    p1.x = 460; p2.x = 800;
    p1.hp = 64; p2.hp = 81;
    p1.meter = 8; p2.meter = 96;
    p1.roundsWon = 0; p2.roundsWon = 1;
    match.timeLeft = 33;
    // Mira's Gale Feather is about to slam into Kibo's block.
    p1.state = 'block'; p1.blocking = true;
    match.projectiles.spawn(p2, 740, 470, -1, p2.def.specialColor);
    match.projectiles.list[0].x = 570;
    match.frozen = true;
    return true;
  }
  if (shot === 'ko') {
    match.phase = 'roundEnd';
    // Mira is down, Kibo stands as the round winner — the banner names
    // the fighter still standing.
    p1.x = 560; p2.x = 760;
    p1.hp = 38; p2.hp = 0;
    p1.meter = 74; p2.meter = 20;
    p1.roundsWon = 1; p2.roundsWon = 1;
    match.timeLeft = 18;
    p2.state = 'ko'; p2.stateT = 30;
    p1.state = 'win'; p1.stateT = 30;
    match.banner = { text: 'K.O.!', sub: 'KIBO WINS THE ROUND — 1 : 1', color: '#ffd166' };
    match.frozen = true;
    return true;
  }
  if (shot === 'super') {
    // Cover shot: Kibo's full-meter EMBER BURST MAX slams into Mira —
    // giant orb, flash, super banner, combo counter, damage numbers.
    match.phase = 'fight';
    match.banner = null;
    match.storm.setRound(2);
    match.storm.forceStrike();
    p1.x = 440; p2.x = 820;
    p1.hp = 64; p2.hp = 63;
    p1.meter = 0; p2.meter = 96;
    p1.roundsWon = 0; p2.roundsWon = 1;
    match.timeLeft = 33;
    match.combo.p1.count = 4; match.combo.p1.timer = 90;
    p1.state = 'attack'; p1.attack = { kind: 'special', t: 14, hasHit: true, move: MOVES.special, super: true };
    match.projectiles.spawn(p1, 700, 470, 1, p1.def.specialColor, true);
    match.sparks.flash(770, 470, p1.def.specialColor);
    match.sparks.burst(770, 470, '#ffffff', 14, 7);
    match.dmgNums.add(870, 530, '18', '#ff5a3c', true);
    match.dmgNums.counter(870, 530);
    match.superFx = { text: p1.def.superName, color: p1.def.specialColor, owner: p1, t: 30 };
    match.hitstop.shake = 10;
    match.frozen = true;
    return true;
  }
  if (shot === 'break') {
    // Round 3: the ridge is falling apart — lightning, a cracked floor,
    // a counter-hit kick, rubble in the air.
    match.phase = 'fight';
    match.banner = null;
    match.round = 3;
    match.storm.setRound(3);
    match.storm.forceStrike();
    match.storm.crackRidge(615);
    p1.x = 555; p2.x = 705;
    p1.hp = 48; p2.hp = 61;
    p1.meter = 62; p2.meter = 40;
    p1.roundsWon = 1; p2.roundsWon = 1;
    match.timeLeft = 22;
    match.combo.p2.count = 3; match.combo.p2.timer = 90;
    p2.startAttack('kick');
    p2.attack.t = p2.attack.move.startup + 1;
    p1.state = 'hit'; p1.stateT = 4; p1.flashT = 5;
    match.sparks.flash(615, 485, '#ffd166');
    match.sparks.burst(615, 485, '#ffffff', 10, 5);
    match.sparks.rubble(615, 590, 12);
    match.dmgNums.add(640, 450, '12', '#ff5a3c', true);
    match.dmgNums.counter(640, 450);
    match.frozen = true;
    return true;
  }
  if (shot === 'finish') {
    // The FINISH! moment in slow motion: Mira down, the ridge split
    // under her, Kibo standing in the zoom.
    match.phase = 'roundEnd';
    match.phaseT = 20;
    match.round = 2;
    match.storm.setRound(2);
    match.storm.crackRidge(760);
    p1.x = 560; p2.x = 760;
    p1.hp = 38; p2.hp = 0;
    p1.meter = 74; p2.meter = 20;
    p1.roundsWon = 1; p2.roundsWon = 1;
    match.timeLeft = 18;
    match.combo.p1.count = 5; match.combo.p1.timer = 90;
    p2.state = 'ko'; p2.stateT = 30;
    p1.state = 'win'; p1.stateT = 30;
    match.koDrama = { winner: p1, loser: p2 };
    match.slowmo = 30;
    match.sparks.rubble(760, 590, 16);
    match.sparks.flash(760, 520, '#ffffff');
    match.dmgNums.add(780, 470, '14', '#ff5a3c', true);
    match.banner = { text: 'K.O.!', sub: 'KIBO WINS THE ROUND — 1 : 1', color: '#ffd166' };
    match.frozen = true;
    return true;
  }
  if (shot === 'faceoff') {
    // The title in a storm: lightning behind the move list and the
    // full frame-data table, both fighters' controls on screen.
    match.phase = 'title';
    match.storm.setRound(2);
    match.storm.forceStrike();
    match.frozen = true;
    return true;
  }
  return false;
}
