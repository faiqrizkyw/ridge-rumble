// Ridge Rumble — tuning, fighters and the move table.
// One clear job: every number the fight runs on lives here, so balance
// changes never touch the fighter, combat or render code.

export const VIEW_W = 1280;
export const VIEW_H = 720;
export const GROUND_Y = 600;
export const STAGE_LEFT = 70;
export const STAGE_RIGHT = 1210;
export const ROUND_TIME = 60;
export const ROUNDS_TO_WIN = 2;
export const GRAVITY = 0.85;
export const WALK_SPEED = 4.6;
export const JUMP_SPEED = -15.5;

// Moves: reach in pixels from the fighter's front edge, damage, and the
// frame budget (60fps). Jab is fast and short, kick is long and slow,
// the special is a projectile that costs meter and wins the long game.
export const MOVES = {
  jab:     { range: 78,  damage: 6,  startup: 5,  active: 3, recovery: 9,  hitstop: 4, knockback: 5,  meter: 8 },
  kick:    { range: 112, damage: 10, startup: 9,  active: 4, recovery: 15, hitstop: 6, knockback: 9,  meter: 12 },
  airKick: { range: 96,  damage: 9,  startup: 4,  active: 6, recovery: 8,  hitstop: 5, knockback: 8,  meter: 10 },
  special: { range: 0,   damage: 12, startup: 13, active: 2, recovery: 20, hitstop: 7, knockback: 11, meter: 0 },
};
export const SPECIAL_COST = 50;
export const BLOCK_CHIP = 1;
export const BLOCK_METER_GAIN = 6;

// Two original fighters. Kibo, an ember fox who climbs the ridge at
// dawn; Mira, a storm heron who rides the ridge winds. Nothing here
// copies a commercial game's names, characters or art.
export const FIGHTERS = {
  kibo: {
    id: 'kibo',
    name: 'KIBO',
    title: 'Ember Fox of the Dawn Ridge',
    body: '#e8632c', dark: '#8f2f10', light: '#ffb347', accent: '#ffd166',
    skin: '#f7c873', pants: '#5b2a1a', height: 132, width: 56,
    walk: 'A / D', jump: 'W', block: 'S', punch: 'F', kick: 'G', special: 'H',
    specialName: 'Ember Burst', specialColor: '#ff7b24',
    taunt: 'The ridge is mine at dawn.',
  },
  mira: {
    id: 'mira',
    name: 'MIRA',
    title: 'Storm Heron of the High Wind',
    body: '#1f9d8f', dark: '#0d4f4a', light: '#7fe3d0', accent: '#a5f3e8',
    skin: '#cfeef0', pants: '#123a4d', height: 138, width: 52,
    walk: '← / →', jump: '↑', block: '↓', punch: 'K', kick: 'L', special: ';',
    specialName: 'Gale Feather', specialColor: '#4de3d1',
    taunt: 'The wind answers only me.',
  },
};

// The stage: a mountain ridge at sunset, drawn in code. Colours are
// chosen so the fighters always read against the background.
export const STAGE = {
  skyTop: '#2b1a4e', skyMid: '#7b2d5e', skyLow: '#e8632c',
  sun: '#ffd166', sunGlow: 'rgba(255, 209, 102, 0.35)',
  farRidge: '#4a2350', midRidge: '#33203f', nearRidge: '#241631',
  ground: '#3a2b4a', groundEdge: '#6b4a7a', grassTuft: '#7fe3d0',
  cloud: 'rgba(255, 214, 180, 0.20)',
};
