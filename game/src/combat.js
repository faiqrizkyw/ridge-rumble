// Ridge Rumble — combat. Hit resolution, hitstop, sparks, projectiles
// and the screen shake that sells a hit. Fighters never touch this
// file's rules directly; the match calls resolveHits once a frame.

import { BLOCK_CHIP, COUNTER_BONUS, GROUND_Y, MOVES, STAGE_LEFT, STAGE_RIGHT, SUPER_DAMAGE } from './config.js';
import { sfx } from './audio.js';

// Floating damage numbers and callouts: the numbers rise off the hit
// point and fade, so a combo reads even in a still screenshot.
export class DamageNumbers {
  constructor() { this.list = []; }
  add(x, y, text, color = '#ffd166', big = false) {
    this.list.push({ x, y, text, color, big, life: 42, max: 42 });
  }
  counter(x, y) {
    this.list.push({ x, y: y - 34, text: 'COUNTER!', color: '#ff5a3c', big: true, life: 46, max: 46 });
  }
  update() {
    for (const n of this.list) { n.y -= 1.1; n.life--; }
    this.list = this.list.filter((n) => n.life > 0);
  }
  draw(ctx) {
    ctx.save();
    ctx.textAlign = 'center';
    for (const n of this.list) {
      const a = Math.max(0, n.life / n.max);
      ctx.globalAlpha = a;
      ctx.font = n.big ? 'bold 30px system-ui, sans-serif' : 'bold 22px system-ui, sans-serif';
      ctx.fillStyle = 'rgba(0,0,0,0.6)';
      ctx.fillText(n.text, n.x + 2, n.y + 2);
      ctx.fillStyle = n.color;
      ctx.fillText(n.text, n.x, n.y);
    }
    ctx.restore();
  }
}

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
  // Rubble from the ridge itself: heavy chunks that arc and fall.
  rubble(x, y, n = 10) {
    const colors = ['#6b4a7a', '#8a6a52', '#3a2b4a', '#ffd166'];
    for (let i = 0; i < n; i++) {
      const a = -Math.PI / 2 + (Math.random() - 0.5) * 2.2;
      const s = 3 + Math.random() * 7;
      this.parts.push({
        x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s,
        life: 26 + Math.random() * 14, max: 40, color: colors[i % colors.length],
        size: 4 + Math.random() * 6, debris: true,
      });
    }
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
  spawn(owner, x, y, dir, color, big = false) {
    this.list.push({
      owner, x, y, vx: dir * (big ? 11 : 9), color, life: 90,
      damage: big ? SUPER_DAMAGE : MOVES.special.damage, big,
    });
  }
  update() {
    for (const p of this.list) { p.x += p.vx; p.life--; }
    this.list = this.list.filter((p) => p.life > 0 && p.x > STAGE_LEFT - 40 && p.x < STAGE_RIGHT + 40);
  }
  draw(ctx) {
    for (const p of this.list) {
      ctx.save();
      // A super projectile is twice the size, with a longer, hotter trail.
      const r = p.big ? 34 : 17;
      const trail = p.big ? 5 : 3;
      const dir = Math.sign(p.vx) || 1;
      for (let i = trail; i >= 1; i--) {
        ctx.globalAlpha = 0.28 - i * 0.04;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x - dir * i * 22, p.y, Math.max(4, r - i * 5), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      ctx.translate(p.x, p.y);
      ctx.fillStyle = p.color;
      ctx.shadowColor = p.color;
      ctx.shadowBlur = p.big ? 44 : 26;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.4, 0, Math.PI * 2);
      ctx.fill();
      if (p.big) {
        // Spikes around the super orb, so it reads as a storm-charged blast.
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 3;
        for (let i = 0; i < 8; i++) {
          const a = (i / 8) * Math.PI * 2;
          ctx.beginPath();
          ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
          ctx.lineTo(Math.cos(a) * (r + 12), Math.sin(a) * (r + 12));
          ctx.stroke();
        }
      }
      ctx.restore();
    }
  }
}

// Resolve one frame of melee: an active attack that reaches its foe
// lands once, then hitstop freezes both fighters for a beat.
// fx is optional: { hit(atk, def, dmg, counter, hx, hy) } reports every
// landed blow to the match (combo, damage numbers, stats).
export function resolveHits(a, b, sparks, hitstop, fx = null) {
  for (const [atk, def] of [[a, b], [b, a]]) {
    const move = atk.activeMove;
    if (!move || !atk.attack || atk.attack.hasHit) continue;
    const reach = atk.front + atk.facing * move.range;
    const defFront = def.x - def.facing * (def.width / 2);
    const defBack = def.x + def.facing * (def.width / 2);
    const inRange = atk.facing > 0
      ? reach >= Math.min(defFront, defBack) && atk.front <= Math.max(defFront, defBack) + 30
      : reach <= Math.max(defFront, defBack) && atk.front >= Math.min(defFront, defBack) - 30;
    // An uppercut reaches high for jumping foes; a sweep only trips a
    // foe standing on the ground.
    const vertical = Math.abs(atk.y - def.y) < (move.airReach ? 220 : 110);
    if (!inRange || !vertical) continue;
    if (move.low && !def.onGround) continue;
    atk.attack.hasHit = true;
    const blocked = def.blocking && def.onGround && def.facing === -atk.facing;
    // A counter hit lands while the foe is still winding up an attack.
    const counter = !blocked && def.attack && def.attack.t < def.attack.move.startup;
    const dmg = blocked ? BLOCK_CHIP : move.damage + (counter ? COUNTER_BONUS : 0);
    def.takeHit(dmg, blocked ? move.knockback * 0.3 : move.knockback, atk.x, blocked,
      { knockdown: !!move.knockdown, launcher: !!move.launcher });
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
      if (move.knockdown || move.launcher) sparks.rubble(hx, hy + 40, 10);
      sfx.hit();
      if (move === MOVES.kick || move === MOVES.airKick) sfx.kick(); else sfx.punch();
    }
    if (fx && fx.hit) fx.hit(atk, def, dmg, counter, hx, hy);
    hitstop.frames = Math.max(hitstop.frames, blocked ? 3 : move.hitstop);
    hitstop.shake = blocked ? 3 : 6;
  }
}

// Projectile hits: a fireball that reaches its foe, or is blocked.
// fx is optional: { hit(...), bigHit(x, y) } — a super impact cracks
// the ridge and slows the world down.
export function resolveProjectiles(projectiles, a, b, sparks, hitstop, fx = null) {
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
    else {
      sparks.burst(def.x, hy, p.color, 18, 7);
      sparks.ring(def.x, hy, '#ffffff');
      sfx.hit(); sfx.special();
      if (p.big) {
        sparks.flash(def.x, hy, p.color);
        sparks.rubble(def.x, hy + 40, 14);
        if (fx && fx.bigHit) fx.bigHit(def.x, hy);
      }
    }
    if (fx && fx.hit) fx.hit(p.owner, def, blocked ? BLOCK_CHIP : p.damage, false, def.x, hy);
    hitstop.frames = Math.max(hitstop.frames, blocked ? 3 : (p.big ? 14 : 7));
    hitstop.shake = p.big ? 16 : 7;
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
