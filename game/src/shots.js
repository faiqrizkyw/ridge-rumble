// Ridge Rumble — screenshot poses. ?shot=start|fight|special|ko sets the
// match into one fixed, readable moment so the maker's screenshots show
// the title, a mid-fight exchange, a special, and a round ending.
// Nothing here is used by normal play; it only poses the scene.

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
  return false;
}
