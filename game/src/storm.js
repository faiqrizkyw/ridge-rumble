// Ridge Rumble — the storm. The ridge fights back: rain slants across
// the sky, lightning strikes on a slow timer, and the ground itself
// cracks and crumbles as the rounds wear on. One job: the living arena
// and its destruction, so render.js stays about drawing, not weather.

import { GROUND_Y, VIEW_H, VIEW_W } from './config.js';

// A crack is a jagged polyline across the fighting ground, drawn from
// fixed offsets so every round's damage is the same every time.
const CRACK_SETS = [
  [], // round 1: the ridge is whole
  [[520, 0, 545, 14, 528, 30, 560, 44, 540, 58]], // round 2: one split
  [ // round 3: the ridge is falling apart
    [520, 0, 545, 14, 528, 30, 560, 44, 540, 58],
    [760, 0, 740, 16, 768, 32, 748, 50],
    [980, 0, 1005, 12, 988, 28, 1012, 46],
  ],
];

function hash(n) {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
}

export class Storm {
  constructor() {
    this.round = 1;
    this.cracks = [];
    this.debrisPiles = [];
    this.flash = 0; // lightning flash, frames left
    this.bolt = null; // [x, points] of the current bolt
    this.nextStrike = 200;
    this.t = 0;
    this.rain = [];
    for (let i = 0; i < 90; i++) {
      this.rain.push({ x: hash(i) * VIEW_W, y: hash(i + 500) * VIEW_H, v: 9 + hash(i + 900) * 6 });
    }
  }

  setRound(round) {
    this.round = round;
    this.cracks = CRACK_SETS[Math.min(round, 3) - 1].map((c) => [...c]);
    this.debrisPiles = round >= 3
      ? [{ x: 1120, y: GROUND_Y, w: 150, h: 26 }, { x: 540, y: GROUND_Y, w: 60, h: 12 }]
      : [];
  }

  // A hard impact splits the ground where it lands. Capped, so the
  // ridge scars but never turns into noise.
  crackRidge(x) {
    if (this.cracks.length >= 6) return;
    const bx = Math.max(120, Math.min(VIEW_W - 120, x));
    this.cracks.push([bx, 0, bx + 18, 14, bx - 8, 30, bx + 22, 46, bx + 4, 60]);
    this.debrisPiles.push({ x: bx - 30, y: GROUND_Y, w: 60, h: 10 });
  }

  forceStrike() {
    this.flash = 9;
    const bx = 200 + hash(this.t + 7) * 880;
    this.bolt = [bx, [[0, 0], [-26, 70], [14, 140], [-18, 210], [8, 300]]];
    this.nextStrike = 260 + Math.floor(hash(this.t + 13) * 160);
  }

  update(t) {
    this.t = t;
    for (const d of this.rain) {
      d.y += d.v;
      d.x -= d.v * 0.35; // the wind slants the rain
      if (d.y > VIEW_H) { d.y = -20; d.x = hash(this.t + d.v * 31) * (VIEW_W + 200); }
      if (d.x < -20) d.x = VIEW_W + 10;
    }
    if (this.flash > 0) this.flash--;
    this.nextStrike--;
    if (this.nextStrike <= 0) this.forceStrike();
  }

  drawRain(ctx) {
    ctx.save();
    ctx.strokeStyle = 'rgba(159, 216, 255, 0.28)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (const d of this.rain) {
      ctx.moveTo(d.x, d.y);
      ctx.lineTo(d.x - 7, d.y + 16);
    }
    ctx.stroke();
    ctx.restore();
  }

  drawLightning(ctx) {
    if (!this.bolt || this.flash <= 0) return;
    const [bx, pts] = this.bolt;
    ctx.save();
    ctx.strokeStyle = '#fff7ae';
    ctx.lineWidth = 4;
    ctx.shadowColor = '#fff7ae';
    ctx.shadowBlur = 18;
    ctx.beginPath();
    ctx.moveTo(bx, 0);
    for (const [dx, dy] of pts) ctx.lineTo(bx + dx, dy);
    ctx.stroke();
    ctx.restore();
    // The whole sky whites out for a beat when the bolt lands.
    ctx.fillStyle = `rgba(255, 250, 220, ${this.flash * 0.03})`;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  }

  drawCracks(ctx) {
    ctx.save();
    ctx.strokeStyle = '#160a24';
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    for (const c of this.cracks) {
      ctx.beginPath();
      ctx.moveTo(c[0], GROUND_Y + c[1]);
      for (let i = 2; i < c.length; i += 2) ctx.lineTo(c[i], GROUND_Y + c[i + 1]);
      ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(255, 209, 102, 0.5)';
    ctx.lineWidth = 1.5;
    for (const c of this.cracks) {
      ctx.beginPath();
      ctx.moveTo(c[0] + 2, GROUND_Y + c[1]);
      for (let i = 2; i < c.length; i += 2) ctx.lineTo(c[i] + 2, GROUND_Y + c[i + 1]);
      ctx.stroke();
    }
    // Rubble where the ridge gave way.
    ctx.fillStyle = '#241631';
    for (const p of this.debrisPiles) {
      ctx.beginPath();
      ctx.moveTo(p.x, p.y + 2);
      ctx.lineTo(p.x + p.w / 2, p.y - p.h);
      ctx.lineTo(p.x + p.w, p.y + 2);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  // Round 3: the right edge of the ridge has sheared clean off.
  get edgeCollapsed() { return this.round >= 3; }
}
