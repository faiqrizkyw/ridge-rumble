// Ridge Rumble — the match. The loop, the rounds, the timer, and the
// wiring between input, fighters, combat and render. The game runs at
// 60 frames a second and needs nothing but this page.

import { FIGHTERS, GROUND_Y, ROUND_TIME, ROUNDS_TO_WIN, VIEW_H, VIEW_W } from './config.js';
import { Fighter } from './fighter.js';
import { Projectiles, Sparks, resolveBodies, resolveHits, resolveProjectiles } from './combat.js';
import { cpuInput, endFrameInput, installInput, isDown, KEYS_P1, KEYS_P2, readFighterInput, takeClicks, wasPressed } from './input.js';
import { drawBanner, drawFighter, drawHUD, drawPause, drawStage, drawTitle } from './render.js';
import { ensureAudio, sfx, startMusic, toggleMute } from './audio.js';
import { applyShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');

const params = new URLSearchParams(location.search);
const shot = params.get('shot');

const match = {
  p1: new Fighter(FIGHTERS.kibo, 420, 1),
  p2: new Fighter(FIGHTERS.mira, 860, -1),
  phase: 'title', // title | intro | fight | roundEnd | matchEnd
  phaseT: 0,
  round: 1,
  timeLeft: ROUND_TIME,
  timeAcc: 0,
  banner: null,
  sparks: new Sparks(),
  projectiles: new Projectiles(),
  hitstop: { frames: 0, shake: 0 },
  vsCpu: false,
  paused: false,
  frozen: false,
  t: 0,
};

installInput(canvas);
applyShot(match, shot);

function setStatus(text) {
  if (statusEl) statusEl.textContent = text;
}

function startRound() {
  match.p1.reset(420, 1);
  match.p2.reset(860, -1);
  match.projectiles.list = [];
  match.sparks.parts = [];
  match.timeLeft = ROUND_TIME;
  match.timeAcc = 0;
  match.phase = 'intro';
  match.phaseT = 0;
  match.banner = { text: `ROUND ${match.round}`, sub: `${match.p1.name} vs ${match.p2.name}`, color: '#ffffff' };
  sfx.bell();
  setStatus(`Round ${match.round}. ${match.p1.name} versus ${match.p2.name}. Fight!`);
}

function startMatch() {
  ensureAudio();
  startMusic();
  match.p1.roundsWon = 0;
  match.p2.roundsWon = 0;
  match.round = 1;
  startRound();
  sfx.select();
}

function endRound(winner, reason) {
  if (match.phase !== 'fight') return;
  if (winner) winner.roundsWon++;
  match.phase = 'roundEnd';
  match.phaseT = 0;
  const loser = winner === match.p1 ? match.p2 : match.p1;
  if (winner) {
    winner.state = 'win';
    winner.stateT = 0;
    match.banner = {
      text: reason === 'time' ? 'TIME UP!' : 'K.O.!',
      sub: `${winner.name} WINS THE ROUND — ${match.p1.roundsWon} : ${match.p2.roundsWon}`,
      color: '#ffd166',
    };
    setStatus(`${winner.name} wins round ${match.round}, ${match.p1.roundsWon} to ${match.p2.roundsWon}.`);
    sfx.ko();
    if (winner.roundsWon >= ROUNDS_TO_WIN) {
      match.phase = 'matchEnd';
      match.banner = { text: `${winner.name} WINS!`, sub: 'Click or press Enter for a rematch', color: '#ffd166' };
      setStatus(`${winner.name} wins the match ${match.p1.roundsWon} to ${match.p2.roundsWon}. Press Enter for a rematch.`);
      sfx.win();
    }
  } else {
    match.banner = { text: 'DRAW!', sub: 'The round is replayed', color: '#ffffff' };
    setStatus('Draw round. Replaying the round.');
  }
}

function updateFight() {
  const { p1, p2 } = match;
  // Timer.
  match.timeAcc++;
  if (match.timeAcc >= 60) {
    match.timeAcc = 0;
    match.timeLeft--;
    if (match.timeLeft <= 0) {
      if (p1.hp === p2.hp) endRound(null, 'time');
      else endRound(p1.hp > p2.hp ? p1 : p2, 'time');
      return;
    }
  }

  // Inputs, then the fighters, then the hits.
  const in1 = readFighterInput(KEYS_P1);
  const in2 = match.vsCpu ? cpuInput(p2, p1, match.projectiles.list) : readFighterInput(KEYS_P2);
  p1.update(in1, p2);
  p2.update(in2, p1);

  // A special that just fired launches its projectile and spends meter.
  for (const f of [p1, p2]) {
    if (f.attack && f.attack.kind === 'special' && f.attack.t === f.attack.move.startup && !f.attack.hasHit) {
      f.attack.hasHit = true;
      f.meter -= 50;
      match.projectiles.spawn(f, f.front + f.facing * 30, f.y - f.height * 0.62, f.facing, f.def.specialColor);
      match.sparks.burst(f.front + f.facing * 30, f.y - f.height * 0.62, f.def.specialColor, 10, 5);
      sfx.special();
    }
  }

  resolveBodies(p1, p2);
  resolveHits(p1, p2, match.sparks, match.hitstop);
  resolveProjectiles(match.projectiles, p1, p2, match.sparks, match.hitstop);
  match.projectiles.update();
  match.sparks.update();

  if (p1.hp <= 0 && p1.state === 'ko') endRound(p2, 'ko');
  else if (p2.hp <= 0 && p2.state === 'ko') endRound(p1, 'ko');
}

function update() {
  match.t++;
  if (match.frozen) return;
  if (wasPressed('KeyM')) {
    const m = toggleMute();
    setStatus(m ? 'Sound muted.' : 'Sound on.');
  }
  if (wasPressed('KeyP') || wasPressed('Escape')) {
    if (match.phase === 'fight' || match.phase === 'intro') match.paused = !match.paused;
  }
  if (match.paused) return;
  if (wasPressed('KeyC') && match.phase === 'title') {
    match.vsCpu = !match.vsCpu;
    sfx.select();
    setStatus(match.vsCpu ? 'Versus CPU mode.' : 'Two player mode.');
  }

  const clicks = takeClicks();
  const clicked = clicks.length > 0;

  if (match.phase === 'title') {
    if (wasPressed('Enter') || wasPressed('Space') || clicked) {
      ensureAudio();
      startMatch();
    }
    return;
  }
  if (match.phase === 'intro') {
    match.phaseT++;
    if (match.phaseT === 50) match.banner = { text: 'FIGHT!', sub: '', color: '#ff5a3c' };
    if (match.phaseT >= 80) {
      match.phase = 'fight';
      match.banner = null;
      sfx.bell();
    }
    return;
  }
  if (match.phase === 'fight') {
    if (match.hitstop.frames > 0) {
      match.hitstop.frames--;
      return; // hitstop: the world freezes for a beat, then resumes
    }
    updateFight();
    return;
  }
  if (match.phase === 'roundEnd') {
    match.phaseT++;
    match.sparks.update();
    if (match.phaseT >= 150) {
      match.round++;
      startRound();
    }
    return;
  }
  if (match.phase === 'matchEnd') {
    match.sparks.update();
    if (wasPressed('Enter') || wasPressed('Space') || clicked) startMatch();
  }
}

function draw() {
  ctx.clearRect(0, 0, VIEW_W, VIEW_H);
  ctx.save();
  if (match.hitstop.shake > 0) {
    ctx.translate((Math.random() - 0.5) * match.hitstop.shake, (Math.random() - 0.5) * match.hitstop.shake);
    match.hitstop.shake *= 0.85;
    if (match.hitstop.shake < 0.5) match.hitstop.shake = 0;
  }
  drawStage(ctx, match.t);
  if (match.phase === 'title') {
    drawTitle(ctx, match.t, match.vsCpu);
  } else {
    match.projectiles.draw(ctx);
    drawFighter(ctx, match.p1, match.t);
    drawFighter(ctx, match.p2, match.t);
    match.sparks.draw(ctx);
    drawHUD(ctx, match);
    if (match.banner) drawBanner(ctx, match.banner.text, match.banner.sub, match.banner.color);
    if (match.paused) drawPause(ctx);
  }
  ctx.restore();
}

function frame() {
  update();
  draw();
  endFrameInput();
  requestAnimationFrame(frame);
}

setStatus('Ridge Rumble. Two player fighting game. Press Enter to fight.');
requestAnimationFrame(frame);
