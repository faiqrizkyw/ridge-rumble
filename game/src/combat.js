// Ridge Rumble — combat. Hit resolution, hitstop, sparks, projectiles
// and the screen shake that sells a hit. Fighters never touch this
// file's rules directly; the match calls resolveHits once a frame.

import { BLOCK_CHIP, GROUND_Y, MOVES, STAGE_LEFT, STAGE_RIGHT } from './config.js';
import { sfx } from './audio.js';

export class Sparks {
  constructor() { this.parts = []; }
  burst(x, y, color, n = 14, speed = 6) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const s = (0.3 + Math.random() * 0.7) * speed;
      this.parts.push({
        x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 1.5,
        life: 14 + Math.random() * 10, max: 24, color,
        size: 2 + Math.random() * 4,
      });
    }
  }
  ring(x, y, color) {
    this.parts.push({ x, y, vx: 0, vy: 0, life: 10, max: 10, color, size: 10, ring: true });
  }
  // A big impact flash: a wide ring plus a bright core, so a hit reads
  // even when the screenshot shrinks the game onto a contact sheet.
  flash(x, y, color) {
    this.parts.push({ x, y, vx: 0, vy: 0, life: 12, max: 12, color: '#ffffff', size: 34, ring: true });
    this.parts.push({ x, y, vx: 0, vy: 0, life: 12, max: 12, color, size: 16, core: true });
    this.burst(x, y, color, 10, 5);
  }
  update() {
    for (const p of this.parts) {
      p.x += p.vx; p.y += p.vy; p.vy += 0.25; p.life--;
      if (p.ring) p.size += 6;
    }
    this.parts = this.parts.filter((p) => p.life > 0);
  }
  draw(ctx) {
    for (const p of this.parts) {
      const a = Math.max(0, p.life / p.max);
      ctx.globalAlpha = a;
      if (p.ring) {
        ctx.strokeStyle = p.color;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.stroke();
      } else if (p.core) {
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * 0.45, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillStyle = p.color;
        ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
      }
    }
    ctx.globalAlpha = 1;
  }
}

export class Projectiles {
  constructor() { this.list = []; }
  spawn(owner, x, y, dir, color) {
    this.list.push({ owner, x, y, vx: dir * 9, color, life: 90, damage: MOVES.special.damage });
  }
  update() {
    for (const p of this.list) { p.x += p.vx; p.life--; }
    this.list = this.list.filter((p) => p.life > 0 && p.x > STAGE_LEFT - 40 && p.x < STAGE_RIGHT + 40);
  }
  draw(ctx) {
    for (const p of this.list) {
      ctx.save();
      // Motion trail: fading orbs behind the projectile so it reads as
      // a fast special even in a still frame.
      const dir = Math.sign(p.vx) || 1;
      for (let i = 3; i >= 1; i--) {
        ctx.globalAlpha = 0.28 - i * 0.06;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x - dir * i * 22, p.y, 15 - i * 3, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      ctx.translate(p.x, p.y);
      ctx.fillStyle = p.color;
      ctx.shadowColor = p.color;
      ctx.shadowBlur = 26;
      ctx.beginPath();
      ctx.arc(0, 0, 17, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(0, 0, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }
}

// Resolve one frame of melee: an active attack that reaches its foe
// lands once, then hitstop freezes both fighters for a beat.
export function resolveHits(a, b, sparks, hitstop) {
  for (const [atk, def] of [[a, b], [b, a]]) {
    const move = atk.activeMove;
    if (!move || !atk.attack || atk.attack.hasHit) continue;
    const reach = atk.front + atk.facing * move.range;
    const defFront = def.x - def.facing * (def.width / 2);
    const defBack = def.x + def.facing * (def.width / 2);
    const inRange = atk.facing > 0
      ? reach >= Math.min(defFront, defBack) && atk.front <= Math.max(defFront, defBack) + 30
      : reach <= Math.max(defFront, defBack) && atk.front >= Math.min(defFront, defBack) - 30;
    const vertical = Math.abs(atk.y - def.y) < 110;
    if (!inRange || !vertical) continue;
    atk.attack.hasHit = true;
    const blocked = def.blocking && def.onGround && def.facing === -atk.facing;
    const dmg = blocked ? BLOCK_CHIP : move.damage;
    def.takeHit(dmg, blocked ? move.knockback * 0.3 : move.knockback, atk.x, blocked);
    atk.gainMeter(move.meter);
    const hx = def.x - def.facing * 20;
    const hy = def.y - def.height * 0.62;
    if (blocked) {
      sparks.burst(hx, hy, '#9fd8ff', 8, 4);
      sparks.ring(hx, hy, '#cfeeff');
      sfx.block();
    } else {
      sparks.burst(hx, hy, '#ffd166', 16, 7);
      sparks.ring(hx, hy, '#ffffff');
      sfx.hit();
      if (move === MOVES.kick || move === MOVES.airKick) sfx.kick(); else sfx.punch();
    }
    hitstop.frames = Math.max(hitstop.frames, blocked ? 3 : move.hitstop);
    hitstop.shake = blocked ? 3 : 6;
  }
}

// Projectile hits: a fireball that reaches its foe, or is blocked.
export function resolveProjectiles(projectiles, a, b, sparks, hitstop) {
  for (const p of [...projectiles.list]) {
    const def = p.owner === a ? b : a;
    if (def.state === 'ko') continue;
    const hitX = Math.abs(p.x - def.x) < def.width / 2 + 12;
    const hitY = Math.abs(p.y - (def.y - def.height * 0.6)) < def.height * 0.6;
    if (!hitX || !hitY) continue;
    projectiles.list.splice(projectiles.list.indexOf(p), 1);
    const blocked = def.blocking && def.onGround;
    def.takeHit(blocked ? BLOCK_CHIP : p.damage, blocked ? 3 : 11, p.x - p.vx, blocked);
    const hy = def.y - def.height * 0.62;
    if (blocked) { sparks.burst(def.x, hy, '#9fd8ff', 8, 4); sfx.block(); }
    else { sparks.burst(def.x, hy, p.color, 18, 7); sparks.ring(def.x, hy, '#ffffff'); sfx.hit(); sfx.special(); }
    hitstop.frames = Math.max(hitstop.frames, blocked ? 3 : 7);
    hitstop.shake = 7;
  }
}

// Keep the fighters from walking through each other.
export function resolveBodies(a, b) {
  const minDist = (a.width + b.width) / 2 - 6;
  const dx = b.x - a.x;
  if (Math.abs(dx) < minDist && Math.abs(a.y - b.y) < 100) {
    const push = (minDist - Math.abs(dx)) / 2;
    const dir = dx >= 0 ? 1 : -1;
    a.x -= dir * push;
    b.x += dir * push;
    a.clampStage();
    b.clampStage();
  }
  if (a.y > GROUND_Y) a.y = GROUND_Y;
  if (b.y > GROUND_Y) b.y = GROUND_Y;
}
