// Ridge Rumble — input. Keyboard for both fighters on one keyboard,
// plus mouse clicks on the canvas buttons. Keys are read as a live set
// so holds, taps and simultaneous presses all work.

export const KEYS_P1 = {
  left: 'KeyA', right: 'KeyD', jump: 'KeyW', block: 'KeyS',
  punch: 'KeyF', kick: 'KeyG', special: 'KeyH',
  sweep: 'KeyV', uppercut: 'KeyT',
};
export const KEYS_P2 = {
  left: 'ArrowLeft', right: 'ArrowRight', jump: 'ArrowUp', block: 'ArrowDown',
  punch: 'KeyK', kick: 'KeyL', special: 'Semicolon',
  sweep: 'Period', uppercut: 'Slash',
};

const down = new Set();
const pressed = new Set(); // edge-triggered: cleared once per frame
const clicks = []; // {x, y} in canvas coordinates, cleared once per frame

const GAME_KEYS = new Set([
  ...Object.values(KEYS_P1), ...Object.values(KEYS_P2),
  'Enter', 'Space', 'KeyM', 'KeyP', 'KeyC', 'Escape',
]);

export function installInput(canvas) {
  window.addEventListener('keydown', (e) => {
    if (GAME_KEYS.has(e.code)) e.preventDefault();
    if (!e.repeat) pressed.add(e.code);
    down.add(e.code);
  });
  window.addEventListener('keyup', (e) => down.delete(e.code));
  window.addEventListener('blur', () => { down.clear(); pressed.clear(); });
  canvas.addEventListener('mousedown', (e) => {
    const r = canvas.getBoundingClientRect();
    clicks.push({
      x: (e.clientX - r.left) * (canvas.width / r.width),
      y: (e.clientY - r.top) * (canvas.height / r.height),
    });
  });
}

export function isDown(code) { return down.has(code); }
export function wasPressed(code) { return pressed.has(code); }
export function takeClicks() { return clicks.splice(0, clicks.length); }
export function endFrameInput() { pressed.clear(); }

// Read one fighter's current intent from the live key set.
export function readFighterInput(keys) {
  return {
    left: isDown(keys.left),
    right: isDown(keys.right),
    jump: wasPressed(keys.jump),
    block: isDown(keys.block),
    punch: wasPressed(keys.punch),
    kick: wasPressed(keys.kick),
    sweep: wasPressed(keys.sweep),
    uppercut: wasPressed(keys.uppercut),
    special: wasPressed(keys.special),
  };
}

// A simple CPU brain for solo play: walk into range, strike when close,
// block sometimes, jump over projectiles, special when the meter is full.
export function cpuInput(me, foe, projectiles) {
  const dist = Math.abs(foe.x - me.x);
  const dir = foe.x > me.x ? 1 : -1;
  const incoming = projectiles.some((p) => p.owner !== me && Math.sign(p.vx) !== dir && Math.abs(p.x - me.x) < 260);
  const out = { left: false, right: false, jump: false, block: false, punch: false, kick: false, sweep: false, uppercut: false, special: false };
  if (me.state === 'hit' || me.state === 'ko' || me.state === 'win') return out;
  if (incoming && Math.random() < 0.6) { out.block = true; return out; }
  if (foe.attack && foe.attack.active && dist < 140 && Math.random() < 0.35) { out.block = true; return out; }
  if (dist > 120) { if (dir > 0) out.right = true; else out.left = true; }
  else if (foe.y < me.y - 40 && Math.random() < 0.3) out.uppercut = true; // anti-air
  else if (Math.random() < 0.06) out.sweep = true;
  else if (Math.random() < 0.09) out.kick = true;
  else if (Math.random() < 0.12) out.punch = true;
  if (me.meter >= 50 && dist > 200 && Math.random() < 0.05) out.special = true;
  if (foe.y < me.y - 40 && Math.random() < 0.2) out.jump = true;
  return out;
}
