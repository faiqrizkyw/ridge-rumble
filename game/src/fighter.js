// Ridge Rumble — the fighter. A small state machine: idle, walk, jump,
// block, attack (with startup / active / recovery), hit and ko.
// Physics, facing and meter live here; hit resolution lives in combat.js.

import { GRAVITY, GROUND_Y, MOVES, SPECIAL_COST, STAGE_LEFT, STAGE_RIGHT, SUPER_COST, WALK_SPEED, JUMP_SPEED } from './config.js';

let nextId = 1;

export class Fighter {
  constructor(def, x, facing) {
    this.id = nextId++;
    this.def = def;
    this.name = def.name;
    this.x = x;
    this.y = GROUND_Y;
    this.vx = 0;
    this.vy = 0;
    this.facing = facing; // 1 = right, -1 = left
    this.hp = 100;
    this.meter = 25; // both fighters open with a little meter
    this.roundsWon = 0;
    this.state = 'idle';
    this.stateT = 0;
    this.attack = null; // {kind, t, hasHit}
    this.onGround = true;
    this.blocking = false;
    this.walkCycle = 0;
    this.flashT = 0; // white flash right after a hit lands
    this.hitStun = 12; // frames spent reeling; knockdowns last longer
  }

  get width() { return this.def.width; }
  get height() { return this.def.height; }
  get front() { return this.x + (this.facing > 0 ? this.width / 2 : -this.width / 2); }
  get busy() { return this.attack !== null || this.state === 'hit' || this.state === 'ko'; }

  reset(x, facing) {
    this.x = x; this.y = GROUND_Y; this.vx = 0; this.vy = 0;
    this.facing = facing; this.hp = 100; this.meter = 25;
    this.state = 'idle'; this.stateT = 0; this.attack = null;
    this.onGround = true; this.blocking = false; this.flashT = 0;
  }

  startAttack(kind) {
    const move = MOVES[kind];
    // A full meter turns a special into a cinematic super.
    const isSuper = kind === 'special' && this.meter >= SUPER_COST;
    this.attack = { kind, t: 0, hasHit: false, move, super: isSuper };
    this.state = 'attack';
    this.stateT = 0;
    this.vx = 0;
    return move;
  }

  takeHit(damage, knockback, fromX, blocked, opts = {}) {
    if (this.state === 'ko') return;
    this.hp = Math.max(0, this.hp - damage);
    this.vx = (this.x < fromX ? -1 : 1) * knockback;
    this.flashT = 6;
    // A sweep knocks the foe flat; an uppercut launches them sky-high.
    this.hitStun = opts.knockdown ? 26 : opts.launcher ? 18 : 12;
    if (this.hp <= 0) {
      this.state = 'ko';
      this.stateT = 0;
      this.attack = null;
      this.vy = -6;
    } else {
      this.state = 'hit';
      this.stateT = 0;
      this.attack = null;
      if (opts.launcher) { this.vy = -9; this.onGround = false; }
      if (blocked) this.meter = Math.min(100, this.meter + 6);
    }
  }

  update(input, foe) {
    this.stateT++;
    if (this.flashT > 0) this.flashT--;
    this.facing = foe.x >= this.x ? 1 : -1;

    if (this.state === 'ko') {
      this.vy += GRAVITY;
      this.y += this.vy;
      if (this.y > GROUND_Y) { this.y = GROUND_Y; this.vy = 0; }
      this.x += this.vx * 0.6;
      this.vx *= 0.9;
      this.x = Math.max(STAGE_LEFT, Math.min(STAGE_RIGHT, this.x));
      return;
    }

    if (this.state === 'hit') {
      this.x += this.vx;
      this.vx *= 0.86;
      // A launched fighter arcs through the air before landing.
      if (!this.onGround) this.applyGravity();
      if (this.stateT >= this.hitStun) { this.state = 'idle'; this.stateT = 0; }
      this.clampStage();
      return;
    }

    if (this.attack) {
      const a = this.attack;
      a.t++;
      const total = a.move.startup + a.move.active + a.move.recovery;
      if (a.t >= total) { this.attack = null; this.state = 'idle'; this.stateT = 0; }
      this.applyGravity();
      this.clampStage();
      return;
    }

    // Free: walk, jump, block, or start an attack.
    this.blocking = !!(input.block && this.onGround);
    if (this.blocking) {
      this.state = 'block';
      this.vx = 0;
    } else if (input.jump && this.onGround) {
      this.vy = JUMP_SPEED;
      this.onGround = false;
      this.state = 'jump';
    } else if (input.left || input.right) {
      const dir = input.left ? -1 : 1;
      this.vx = dir * WALK_SPEED;
      this.x += this.vx;
      this.state = 'walk';
      this.walkCycle += 0.25;
    } else {
      this.vx = 0;
      this.state = this.onGround ? 'idle' : 'jump';
    }

    if (input.punch) this.startAttack('jab');
    else if (input.kick) this.startAttack(this.onGround ? 'kick' : 'airKick');
    else if (input.sweep && this.onGround) this.startAttack('sweep');
    else if (input.uppercut && this.onGround) this.startAttack('uppercut');
    else if (input.special && this.meter >= SPECIAL_COST) this.startAttack('special');

    this.applyGravity();
    this.clampStage();
  }

  applyGravity() {
    this.vy += GRAVITY;
    this.y += this.vy;
    if (this.y >= GROUND_Y) {
      this.y = GROUND_Y;
      this.vy = 0;
      this.onGround = true;
      if (this.state === 'jump') this.state = 'idle';
    } else {
      this.onGround = false;
    }
  }

  clampStage() {
    this.x = Math.max(STAGE_LEFT + this.width / 2, Math.min(STAGE_RIGHT - this.width / 2, this.x));
  }

  // Is the attack in its active window right now?
  get activeMove() {
    if (!this.attack) return null;
    const a = this.attack;
    if (a.t >= a.move.startup && a.t < a.move.startup + a.move.active) return a.move;
    return null;
  }

  gainMeter(n) { this.meter = Math.min(100, this.meter + n); }
}
