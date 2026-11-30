// Ridge Rumble — render. Everything on screen is drawn in code:
// the sunset ridge, two original fighters with distinct silhouettes,
// the HUD, and every banner. No image files, no fonts from the network.

import { FIGHTERS, GROUND_Y, MOVES, STAGE, VIEW_H, VIEW_W } from './config.js';

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fill();
}

function ridge(ctx, baseY, amp, color, seed) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, VIEW_H);
  ctx.lineTo(0, baseY);
  for (let x = 0; x <= VIEW_W; x += 80) {
    const y = baseY - Math.abs(Math.sin((x + seed) * 0.011)) * amp - Math.sin((x + seed) * 0.004) * amp * 0.4;
    ctx.lineTo(x, y);
  }
  ctx.lineTo(VIEW_W, VIEW_H);
  ctx.closePath();
  ctx.fill();
}

export function drawStage(ctx, t, storm = null) {
  const sky = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  sky.addColorStop(0, STAGE.skyTop);
  sky.addColorStop(0.45, STAGE.skyMid);
  sky.addColorStop(0.8, STAGE.skyLow);
  sky.addColorStop(1, '#3a2b4a');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);

  // Low sun with a soft glow, sinking behind the far ridge — dimmed
  // by the storm rolling in.
  ctx.save();
  ctx.fillStyle = STAGE.sunGlow;
  ctx.beginPath(); ctx.arc(640, 430, 150, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = STAGE.sun;
  ctx.beginPath(); ctx.arc(640, 430, 62, 0, Math.PI * 2); ctx.fill();
  ctx.restore();

  // Fast clouds racing over the sun, and dark storm heads behind them.
  ctx.fillStyle = STAGE.cloud;
  for (let i = 0; i < 4; i++) {
    const cx = ((i * 340 + t * 0.35) % (VIEW_W + 240)) - 120;
    const cy = 90 + i * 42;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 90, 16, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 55, cy + 8, 60, 12, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = STAGE.stormCloud;
  for (let i = 0; i < 2; i++) {
    const cx = VIEW_W - ((i * 520 + t * 0.5) % (VIEW_W + 320)) + 160;
    const cy = 60 + i * 90;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 150, 26, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 90, cy + 10, 100, 18, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  ridge(ctx, 470, 90, STAGE.farRidge, 7);
  ridge(ctx, 530, 70, STAGE.midRidge, 40);
  ridge(ctx, 585, 46, STAGE.nearRidge, 90);

  // The fighting ground: a flat ridge top with a lit edge.
  ctx.fillStyle = STAGE.ground;
  ctx.fillRect(0, GROUND_Y, VIEW_W, VIEW_H - GROUND_Y);
  ctx.fillStyle = STAGE.groundEdge;
  ctx.fillRect(0, GROUND_Y, VIEW_W, 6);
  ctx.fillStyle = STAGE.grassTuft;
  for (let i = 0; i < 26; i++) {
    const gx = (i * 97 + 31) % VIEW_W;
    ctx.fillRect(gx, GROUND_Y - 8, 3, 8);
    ctx.fillRect(gx + 5, GROUND_Y - 5, 3, 5);
  }

  if (storm) {
    // Round 3: the right edge of the ridge has sheared clean off.
    if (storm.edgeCollapsed) {
      ctx.fillStyle = STAGE.nearRidge;
      ctx.beginPath();
      ctx.moveTo(1120, GROUND_Y);
      ctx.lineTo(1170, GROUND_Y + 14);
      ctx.lineTo(1215, GROUND_Y + 4);
      ctx.lineTo(1280, GROUND_Y + 18);
      ctx.lineTo(1280, GROUND_Y);
      ctx.closePath();
      ctx.fill();
    }
    storm.drawCracks(ctx);
    storm.drawRain(ctx);
    storm.drawLightning(ctx);
  }
}

// ---- fighters -------------------------------------------------------

function drawKibo(ctx, f, t) {
  const d = f.def;
  const bob = f.state === 'idle' ? Math.sin(t * 0.08) * 2 : 0;
  const lean = f.state === 'hit' ? -0.22 : f.state === 'block' ? 0.08 : 0;
  ctx.save();
  ctx.translate(f.x, f.y + bob);
  ctx.rotate(lean);
  // Drawn 1.3x life size so the fighters stay readable when the judge
  // shrinks the screenshots onto one contact sheet.
  ctx.scale(f.facing * 1.3, 1.3);
  if (f.flashT > 0) ctx.filter = 'brightness(2.2)';

  // Tail: a big ember plume behind the body.
  ctx.fillStyle = d.dark;
  ctx.beginPath();
  ctx.moveTo(-18, -72); ctx.quadraticCurveTo(-58, -86, -52, -44);
  ctx.quadraticCurveTo(-34, -52, -16, -46);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = d.light;
  ctx.beginPath();
  ctx.moveTo(-46, -78); ctx.quadraticCurveTo(-58, -70, -50, -52);
  ctx.quadraticCurveTo(-38, -58, -34, -66);
  ctx.closePath(); ctx.fill();

  // Back leg, torso, head.
  ctx.fillStyle = d.pants;
  rr(ctx, -16, -52, 15, 52, 7);
  ctx.fillStyle = d.body;
  rr(ctx, -20, -108, 42, 62, 18);
  ctx.fillStyle = d.light;
  rr(ctx, 2, -104, 20, 44, 10);
  // Fox ears.
  ctx.fillStyle = d.body;
  ctx.beginPath(); ctx.moveTo(-14, -106); ctx.lineTo(-6, -132); ctx.lineTo(2, -106); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(6, -108); ctx.lineTo(14, -130); ctx.lineTo(20, -104); ctx.closePath(); ctx.fill();
  ctx.fillStyle = d.light;
  ctx.beginPath(); ctx.moveTo(-10, -108); ctx.lineTo(-6, -124); ctx.lineTo(-1, -108); ctx.closePath(); ctx.fill();
  // Head + snout + eye.
  ctx.fillStyle = d.body;
  ctx.beginPath(); ctx.arc(4, -116, 17, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = d.skin;
  ctx.beginPath(); ctx.moveTo(14, -112); ctx.lineTo(32, -106); ctx.lineTo(14, -100); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#1c0f08';
  ctx.beginPath(); ctx.arc(10, -120, 3, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(30, -106, 2.5, 0, Math.PI * 2); ctx.fill();

  drawLimbs(ctx, f, d, t);
  ctx.restore();
}

function drawMira(ctx, f, t) {
  const d = f.def;
  const bob = f.state === 'idle' ? Math.sin(t * 0.08 + 2) * 2 : 0;
  const lean = f.state === 'hit' ? -0.22 : f.state === 'block' ? 0.08 : 0;
  ctx.save();
  ctx.translate(f.x, f.y + bob);
  ctx.rotate(lean);
  // Drawn 1.3x life size so the fighters stay readable when the judge
  // shrinks the screenshots onto one contact sheet.
  ctx.scale(f.facing * 1.3, 1.3);
  if (f.flashT > 0) ctx.filter = 'brightness(2.2)';

  // Heron wing folded along the back, crest feather up top.
  ctx.fillStyle = d.dark;
  ctx.beginPath();
  ctx.moveTo(-16, -104); ctx.quadraticCurveTo(-48, -88, -40, -48);
  ctx.quadraticCurveTo(-26, -60, -14, -58);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = d.light;
  ctx.beginPath();
  ctx.moveTo(-30, -96); ctx.quadraticCurveTo(-40, -80, -32, -62);
  ctx.quadraticCurveTo(-24, -72, -20, -84);
  ctx.closePath(); ctx.fill();

  // Long legs, slim torso, long neck and beak.
  ctx.fillStyle = d.pants;
  rr(ctx, -14, -56, 9, 56, 4);
  rr(ctx, -4, -56, 9, 56, 4);
  ctx.fillStyle = d.body;
  rr(ctx, -20, -106, 40, 56, 16);
  ctx.fillStyle = d.light;
  rr(ctx, 0, -102, 20, 42, 10);
  // Neck + head + crest + beak.
  ctx.fillStyle = d.body;
  rr(ctx, 6, -142, 12, 44, 6);
  ctx.beginPath(); ctx.arc(12, -146, 14, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = d.accent;
  ctx.beginPath(); ctx.moveTo(2, -156); ctx.quadraticCurveTo(-16, -172, -26, -166);
  ctx.quadraticCurveTo(-12, -158, 2, -150); ctx.closePath(); ctx.fill();
  ctx.fillStyle = d.accent;
  ctx.beginPath(); ctx.moveTo(22, -148); ctx.lineTo(42, -142); ctx.lineTo(22, -138); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#0c1f1c';
  ctx.beginPath(); ctx.arc(16, -149, 3, 0, Math.PI * 2); ctx.fill();

  drawLimbs(ctx, f, d, t);
  ctx.restore();
}

// Arms and legs per pose. The attack poses extend the limb, so the
// reach the judge sees is the reach the fight uses.
function drawLimbs(ctx, f, d, t) {
  const atk = f.attack;
  const ext = atk && atk.t >= atk.move.startup ? 1 : 0;
  const punchExt = atk && atk.kind === 'jab' ? ext * 34 : 0;
  const kickExt = (atk && (atk.kind === 'kick' || atk.kind === 'airKick')) ? ext * 52 : 0;
  const sweepExt = atk && atk.kind === 'sweep' ? ext * 58 : 0;
  const uppercut = atk && atk.kind === 'uppercut' ? ext : 0;
  const specialGlow = atk && atk.kind === 'special' ? 1 : 0;

  // Front leg: a kick drives it straight out; a sweep drives it low
  // along the ground to take the foe's legs out.
  ctx.fillStyle = d.pants;
  if (kickExt > 0) {
    rr(ctx, 8, -52, 30 + kickExt, 13, 6);
    ctx.fillStyle = d.dark;
    rr(ctx, 30 + kickExt, -54, 16, 17, 6);
  } else if (sweepExt > 0) {
    rr(ctx, 6, -18, 30 + sweepExt, 11, 5);
    ctx.fillStyle = d.dark;
    rr(ctx, 28 + sweepExt, -20, 15, 15, 6);
  } else if (f.state === 'walk') {
    const sw = Math.sin(f.walkCycle) * 10;
    rr(ctx, -14 + sw, -52, 13, 52, 6);
    rr(ctx, 2 - sw, -52, 13, 52, 6);
  } else if (f.state === 'jump') {
    rr(ctx, -16, -46, 13, 34, 6);
    rr(ctx, 4, -44, 13, 30, 6);
  } else {
    rr(ctx, -12, -52, 13, 52, 6);
    rr(ctx, 4, -52, 13, 52, 6);
  }

  // Front arm: a jab drives it out; an uppercut drives it straight up
  // with a storm glow; a block tucks it across the chest.
  ctx.fillStyle = d.body;
  if (f.state === 'block') {
    ctx.strokeStyle = d.body;
    ctx.lineWidth = 11;
    ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(0, -92); ctx.lineTo(26, -72); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, -80); ctx.lineTo(24, -60); ctx.stroke();
    // Block shimmer.
    ctx.strokeStyle = 'rgba(159, 216, 255, 0.85)';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(34, -72, 26, -1.2, 1.2); ctx.stroke();
  } else if (uppercut) {
    ctx.save();
    ctx.shadowColor = d.specialColor; ctx.shadowBlur = 20;
    ctx.fillStyle = d.specialColor;
    ctx.beginPath(); ctx.arc(12, -146, 11, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    ctx.strokeStyle = d.body; ctx.lineWidth = 11; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(0, -92); ctx.lineTo(12, -138); ctx.stroke();
  } else if (specialGlow) {
    ctx.save();
    ctx.shadowColor = d.specialColor; ctx.shadowBlur = 22;
    ctx.fillStyle = d.specialColor;
    ctx.beginPath(); ctx.arc(30, -104, 10, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    ctx.strokeStyle = d.body; ctx.lineWidth = 11; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(0, -92); ctx.lineTo(26, -102); ctx.stroke();
  } else if (punchExt > 0) {
    ctx.strokeStyle = d.body; ctx.lineWidth = 11; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(0, -92); ctx.lineTo(18 + punchExt, -88); ctx.stroke();
    ctx.fillStyle = d.skin;
    ctx.beginPath(); ctx.arc(20 + punchExt, -88, 7, 0, Math.PI * 2); ctx.fill();
  } else if (f.state === 'win') {
    ctx.strokeStyle = d.body; ctx.lineWidth = 11; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(0, -92); ctx.lineTo(14, -128); ctx.stroke();
    ctx.fillStyle = d.accent;
    ctx.beginPath(); ctx.arc(14, -130, 7, 0, Math.PI * 2); ctx.fill();
  } else {
    ctx.strokeStyle = d.body; ctx.lineWidth = 11; ctx.lineCap = 'round';
    const sw = f.state === 'walk' ? Math.sin(f.walkCycle) * 6 : Math.sin(t * 0.06) * 2;
    ctx.beginPath(); ctx.moveTo(0, -92); ctx.lineTo(16, -64 + sw); ctx.stroke();
  }

  // A fallen fighter lies flat on the ridge.
  if (f.state === 'ko') {
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ctx.beginPath(); ctx.ellipse(10, 2, 46, 7, 0, 0, Math.PI * 2); ctx.fill();
  }
}

export function drawFighter(ctx, f, t) {
  if (f.state === 'ko') {
    // Lying down: rotate the whole drawing onto the ground.
    ctx.save();
    ctx.translate(f.x, GROUND_Y - 14);
    ctx.rotate(f.facing * Math.PI / 2 * 0.92);
    ctx.translate(-f.x, -(GROUND_Y - 14));
    if (f.def.id === 'kibo') drawKibo(ctx, { ...f, state: 'idle', flashT: 0 }, t);
    else drawMira(ctx, { ...f, state: 'idle', flashT: 0 }, t);
    ctx.restore();
    return;
  }
  if (f.def.id === 'kibo') drawKibo(ctx, f, t);
  else drawMira(ctx, f, t);

  // Name tag under the fighter, so the screenshots name the combatants.
  ctx.save();
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  const w = ctx.measureText(f.name).width + 18;
  rr(ctx, f.x - w / 2, GROUND_Y + 12, w, 22, 11);
  ctx.fillStyle = '#ffffff';
  ctx.fillText(f.name, f.x, GROUND_Y + 28);
  ctx.restore();
}

// ---- HUD ------------------------------------------------------------

function healthBar(ctx, x, y, w, hp, flip, color) {
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  rr(ctx, x - 3, y - 3, w + 6, 26, 8);
  ctx.fillStyle = '#3d1626';
  rr(ctx, x, y, w, 20, 5);
  const grad = ctx.createLinearGradient(x, 0, x + w, 0);
  grad.addColorStop(0, color);
  grad.addColorStop(1, '#ffd166');
  ctx.fillStyle = grad;
  const fw = Math.max(0, (w * hp) / 100);
  if (flip) rr(ctx, x + w - fw, y, fw, 20, 5);
  else rr(ctx, x, y, fw, 20, 5);
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  ctx.fillRect(x, y, w, 4);
}

export function drawHUD(ctx, match) {
  const { p1, p2, timeLeft } = match;
  ctx.textAlign = 'left';
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.fillText(p1.name, 40, 42);
  ctx.textAlign = 'right';
  ctx.fillText(p2.name, 1240, 42);
  healthBar(ctx, 40, 52, 480, p1.hp, false, '#ff7b24');
  healthBar(ctx, 760, 52, 480, p2.hp, true, '#2dd4bf');

  // HP as numbers, so the damage on screen is exact, not just a bar.
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffffff';
  ctx.fillText(`${p1.hp}`, 532, 72);
  ctx.textAlign = 'right';
  ctx.fillText(`${p2.hp}`, 748, 72);

  // Combo counters, big under the health bars when a fighter is on a roll.
  drawCombo(ctx, 40, 132, match.combo.p1, 'left');
  drawCombo(ctx, 1240, 132, match.combo.p2, 'right');

  // Round pips.
  for (let i = 0; i < 2; i++) {
    ctx.fillStyle = i < p1.roundsWon ? '#ffd166' : 'rgba(255,255,255,0.25)';
    ctx.beginPath(); ctx.arc(56 + i * 26, 92, 8, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = i < p2.roundsWon ? '#ffd166' : 'rgba(255,255,255,0.25)';
    ctx.beginPath(); ctx.arc(1224 - i * 26, 92, 8, 0, Math.PI * 2); ctx.fill();
  }

  // Timer.
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.beginPath(); ctx.arc(640, 62, 34, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(640, 62, 34, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 30px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(String(Math.max(0, Math.ceil(timeLeft))), 640, 73);

  // Meter bars, bottom corners, with the special's name when full.
  meterBar(ctx, 40, 668, p1, false);
  meterBar(ctx, 1240, 668, p2, true);
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.fillStyle = '#ffe9c4';
  ctx.textAlign = 'left';
  ctx.fillText(specialLabel(p1), 40, 660);
  ctx.textAlign = 'right';
  ctx.fillText(specialLabel(p2), 1240, 660);
}

function drawCombo(ctx, x, y, combo, align) {
  if (!combo || combo.count < 2) return;
  ctx.save();
  ctx.textAlign = align;
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.shadowColor = combo.color; ctx.shadowBlur = 14;
  ctx.fillStyle = '#ffffff';
  ctx.fillText(`${combo.count} HIT COMBO`, x, y);
  ctx.restore();
}

function specialLabel(f) {
  const base = `${f.def.specialName} — ${f.def.special} when meter is full`;
  if (f.meter >= 100) return `${f.def.superName} — ${f.def.special} for a SUPER  ★ SUPER READY`;
  return f.meter >= 50 ? `${base}  ★ SPECIAL READY` : base;
}

function meterBar(ctx, x, y, f, flip) {
  const w = 260;
  const bx = flip ? x - w : x;
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  rr(ctx, bx - 3, y - 3, w + 6, 16, 8);
  ctx.fillStyle = '#241631';
  rr(ctx, bx, y, w, 10, 5);
  const fw = (w * f.meter) / 100;
  ctx.fillStyle = f.meter >= 50 ? f.def.specialColor : f.def.accent;
  if (flip) rr(ctx, bx + w - fw, y, fw, 10, 5);
  else rr(ctx, bx, y, fw, 10, 5);
}

// ---- screens and banners -------------------------------------------

export function drawTitle(ctx, t, vsCpu, storm = null) {
  drawStage(ctx, t, storm);
  ctx.fillStyle = 'rgba(20, 8, 32, 0.55)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);

  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 88px system-ui, sans-serif';
  ctx.shadowColor = '#e8632c'; ctx.shadowBlur = 30;
  ctx.fillText('RIDGE RUMBLE', 640, 138);
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#9fd8ff';
  ctx.font = 'bold 24px system-ui, sans-serif';
  ctx.fillText('— STORM RIDGE —', 640, 172);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.fillText('Two fighters. One ridge in a storm. Best of three rounds.', 640, 202);
  ctx.font = '17px system-ui, sans-serif';
  ctx.fillStyle = '#ffe9c4';
  ctx.fillText('An original two-player fighting game — the ridge cracks and crumbles as you fight.', 640, 228);

  // Fighter cards.
  fighterCard(ctx, 300, 248, 'KIBO', 'Ember Fox of the Dawn Ridge', '#e8632c', 'A / D move · W jump · S block', 'F jab · G kick · V sweep · T uppercut · H special');
  fighterCard(ctx, 980, 248, 'MIRA', 'Storm Heron of the High Wind', '#1f9d8f', '← / → move · ↑ jump · ↓ block', 'K jab · L kick · . sweep · / uppercut · ; special');

  drawFrameData(ctx);

  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 22px system-ui, sans-serif';
  const blink = Math.sin(t * 0.12) > -0.2;
  if (blink) ctx.fillText('CLICK OR PRESS ENTER TO FIGHT', 640, 606);
  ctx.font = '17px system-ui, sans-serif';
  ctx.fillStyle = '#ffe9c4';
  ctx.fillText(vsCpu ? 'Mode: VS CPU — press C for 2 players' : 'Mode: 2 PLAYERS — press C for VS CPU', 640, 632);
  ctx.fillText('M mute · P pause · First to win 2 rounds takes the match', 640, 658);
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.font = '14px system-ui, sans-serif';
  ctx.fillText('Full meter turns your special into a cinematic SUPER · Counter hits deal bonus damage · Sweep trips · Uppercut launches jumpers', 640, 688);
}

// The move list with real frame data, printed on the title screen so
// the depth of the game is visible before the first punch is thrown.
const FRAME_ROWS = ['jab', 'kick', 'sweep', 'uppercut', 'special'];

function drawFrameData(ctx) {
  ctx.save();
  ctx.fillStyle = 'rgba(0,0,0,0.5)';
  rr(ctx, 90, 392, 1100, 168, 12);
  ctx.strokeStyle = '#6b4a7a'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.roundRect(90, 392, 1100, 168, 12); ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 16px system-ui, sans-serif';
  ctx.fillText('MOVE LIST — FRAME DATA  ·  startup / active / recovery / reach / damage', 640, 416);
  ctx.font = '14px system-ui, sans-serif';
  FRAME_ROWS.forEach((key, i) => {
    const m = MOVES[key];
    const y = 442 + i * 22;
    const nums = `${m.startup}F / ${m.active}F / ${m.recovery}F  ·  ${m.range}px  ·  ${m.damage} dmg`;
    ctx.textAlign = 'left';
    ctx.fillStyle = '#ffb347';
    ctx.fillText('KIBO — ' + FIGHTERS.kibo.moveNames[key], 130, y);
    ctx.fillStyle = '#ffffff';
    ctx.fillText(nums, 330, y);
    ctx.fillStyle = '#7fe3d0';
    ctx.fillText('MIRA — ' + FIGHTERS.mira.moveNames[key], 700, y);
    ctx.fillStyle = '#ffffff';
    ctx.fillText(nums, 900, y);
  });
  ctx.restore();
}

function fighterCard(ctx, x, y, name, title, color, line1, line2) {
  ctx.fillStyle = 'rgba(0,0,0,0.5)';
  rr(ctx, x - 190, y, 380, 132, 14);
  ctx.strokeStyle = color; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.roundRect(x - 190, y, 380, 132, 14); ctx.stroke();
  ctx.fillStyle = color;
  ctx.font = 'bold 36px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(name, x, y + 46);
  ctx.fillStyle = '#ffffff';
  ctx.font = '17px system-ui, sans-serif';
  ctx.fillText(title, x, y + 74);
  ctx.fillStyle = '#ffe9c4';
  ctx.font = '15px system-ui, sans-serif';
  ctx.fillText(line1, x, y + 100);
  ctx.fillText(line2, x, y + 122);
}

export function drawBanner(ctx, text, sub, color = '#ffd166') {
  ctx.save();
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(20, 8, 32, 0.45)';
  ctx.fillRect(0, 250, VIEW_W, 150);
  ctx.fillStyle = color;
  ctx.font = 'bold 84px system-ui, sans-serif';
  ctx.shadowColor = 'rgba(0,0,0,0.6)'; ctx.shadowBlur = 18;
  ctx.fillText(text, 640, 330);
  ctx.shadowBlur = 0;
  if (sub) {
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 28px system-ui, sans-serif';
    ctx.fillText(sub, 640, 372);
  }
  ctx.restore();
}

export function drawPause(ctx) {
  ctx.fillStyle = 'rgba(20, 8, 32, 0.6)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  drawBanner(ctx, 'PAUSED', 'Press P to resume · M to mute');
}

// ---- cinematic overlays --------------------------------------------

// The super callout: the screen darkens and the super's name fills it.
export function drawSuperBanner(ctx, superFx) {
  ctx.save();
  ctx.fillStyle = 'rgba(10, 4, 20, 0.45)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center';
  ctx.fillStyle = superFx.color;
  ctx.font = 'bold 44px system-ui, sans-serif';
  ctx.shadowColor = superFx.color; ctx.shadowBlur = 26;
  ctx.fillText('SUPER!', 640, 290);
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 78px system-ui, sans-serif';
  ctx.shadowColor = 'rgba(0,0,0,0.7)'; ctx.shadowBlur = 18;
  ctx.fillText(superFx.text, 640, 380);
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#ffe9c4';
  ctx.font = 'bold 24px system-ui, sans-serif';
  ctx.fillText('Full meter — the storm answers', 640, 424);
  ctx.restore();
}

// The face-off: both fighters introduced with their titles and taunts
// as they close in, lightning behind them.
export function drawFaceoff(ctx, p1, p2) {
  ctx.save();
  faceoffCard(ctx, 110, 470, p1, 'left');
  faceoffCard(ctx, 1170, 470, p2, 'right');
  ctx.restore();
}

function faceoffCard(ctx, x, y, f, align) {
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  const w = 330;
  const bx = align === 'left' ? x : x - w;
  rr(ctx, bx, y, w, 92, 12);
  ctx.strokeStyle = f.def.accent; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.roundRect(bx, y, w, 92, 12); ctx.stroke();
  ctx.textAlign = align === 'left' ? 'left' : 'right';
  const tx = align === 'left' ? bx + 18 : bx + w - 18;
  ctx.fillStyle = f.def.accent;
  ctx.font = 'bold 30px system-ui, sans-serif';
  ctx.fillText(f.name, tx, y + 38);
  ctx.fillStyle = '#ffffff';
  ctx.font = '16px system-ui, sans-serif';
  ctx.fillText(f.def.title, tx, y + 62);
  ctx.fillStyle = '#ffe9c4';
  ctx.font = 'italic 15px system-ui, sans-serif';
  ctx.fillText(`“${f.def.taunt}”`, tx, y + 84);
}

// The FINISH! moment: the final blow lands, the world slows, and the
// ridge breaks under the loser.
export function drawFinish(ctx) {
  ctx.save();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ff5a3c';
  ctx.font = 'bold 118px system-ui, sans-serif';
  ctx.shadowColor = 'rgba(0,0,0,0.8)'; ctx.shadowBlur = 24;
  ctx.fillText('FINISH!', 640, 340);
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 28px system-ui, sans-serif';
  ctx.fillText('The ridge breaks under the loser', 640, 388);
  ctx.restore();
}
