// Ridge Rumble — the match. The loop, the rounds, the timer, and the
// wiring between input, fighters, combat and render. The game runs at
// 60 frames a second and needs nothing but this page.

import { FIGHTERS, GROUND_Y, ROUND_TIME, ROUNDS_TO_WIN, SUPER_COST, VIEW_H, VIEW_W } from './config.js';
import { Fighter } from './fighter.js';
import { DamageNumbers, Projectiles, Sparks, resolveBodies, resolveHits, resolveProjectiles } from './combat.js';
import { cpuInput, endFrameInput, installInput, isDown, KEYS_P1, KEYS_P2, readFighterInput, takeClicks, wasPressed } from './input.js';
import { drawBanner, drawFaceoff, drawFighter, drawFinish, drawHUD, drawPause, drawStage, drawSuperBanner, drawTitle } from './render.js';
import { ensureAudio, sfx, startMusic, toggleMute } from './audio.js';
import { Storm } from './storm.js';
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
  dmgNums: new DamageNumbers(),
  storm: new Storm(),
  projectiles: new Projectiles(),
  hitstop: { frames: 0, shake: 0 },
  vsCpu: false,
  paused: false,
  frozen: false,
  t: 0,
  // Cinematic state: a super in flight, a slow-mo KO, a combo in progress.
  superFx: null, // { text, color, owner, t }
  slowmo: 0, // frames of slow motion left (KO drama, super impact)
  koDrama: null, // { winner, loser } while FINISH! is on screen
  combo: {
    p1: { count: 0, timer: 0, color: '#ffb347' },
    p2: { count: 0, timer: 0, color: '#7fe3d0' },
  },
  stats: { p1: { hits: 0, maxCombo: 0 }, p2: { hits: 0, maxCombo: 0 } },
};

// Every landed blow feeds the combo counter, the damage numbers and
// the match stats the results screen reports.
function makeFx() {
  return {
    hit(atk, def, dmg, counter, hx, hy) {
      const myCombo = atk === match.p1 ? match.combo.p1 : match.combo.p2;
      const foeCombo = atk === match.p1 ? match.combo.p2 : match.combo.p1;
      const myStats = atk === match.p1 ? match.stats.p1 : match.stats.p2;
      if (dmg > 1) { // chip damage off a block breaks no combo and starts none
        myCombo.count++;
        myCombo.timer = 90;
        myStats.hits++;
        myStats.maxCombo = Math.max(myStats.maxCombo, myCombo.count);
        foeCombo.count = 0;
        foeCombo.timer = 0;
        match.dmgNums.add(hx, hy, String(dmg), counter ? '#ff5a3c' : '#ffd166', counter);
        if (counter) match.dmgNums.counter(hx, hy);
      }
    },
    bigHit(x, y) {
      // A super impact cracks the ridge, calls down lightning and
      // slows the world for a beat.
      match.slowmo = 12;
      match.storm.crackRidge(x);
      match.storm.forceStrike();
    },
  };
}

installInput(canvas);
applyShot(match, shot);

function setStatus(text) {
  if (statusEl) statusEl.textContent = text;
}

function startRound() {
  match.p1.reset(300, 1);
  match.p2.reset(980, -1);
  match.projectiles.list = [];
  match.sparks.parts = [];
  match.dmgNums.list = [];
  match.superFx = null;
  match.koDrama = null;
  match.slowmo = 0;
  match.combo.p1.count = 0; match.combo.p1.timer = 0;
  match.combo.p2.count = 0; match.combo.p2.timer = 0;
  match.storm.setRound(match.round);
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
  match.stats = { p1: { hits: 0, maxCombo: 0 }, p2: { hits: 0, maxCombo: 0 } };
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
    if (reason === 'ko') {
      // The dramatic KO: slow motion, a zoom, FINISH! on screen, and
      // the ridge splits under the loser.
      match.koDrama = { winner, loser };
      match.slowmo = 40;
      match.storm.crackRidge(loser.x);
      match.sparks.rubble(loser.x, GROUND_Y - 10, 16);
      match.sparks.flash(loser.x, loser.y - 80, '#ffffff');
    }
    match.banner = {
      text: reason === 'time' ? 'TIME UP!' : 'K.O.!',
      sub: `${winner.name} WINS THE ROUND — ${match.p1.roundsWon} : ${match.p2.roundsWon}`,
      color: '#ffd166',
    };
    setStatus(`${winner.name} wins round ${match.round}, ${match.p1.roundsWon} to ${match.p2.roundsWon}.`);
    sfx.ko();
    if (winner.roundsWon >= ROUNDS_TO_WIN) {
      match.phase = 'matchEnd';
      const wStats = winner === match.p1 ? match.stats.p1 : match.stats.p2;
      match.banner = {
        text: `${winner.name} WINS!`,
        sub: `${match.p1.roundsWon} – ${match.p2.roundsWon}  ·  MAX COMBO x${wStats.maxCombo}  ·  ${wStats.hits} HITS  ·  Click or press Enter for a rematch`,
        color: '#ffd166',
      };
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
  // A full meter fires a cinematic super instead: a giant storm-charged
  // orb, a name banner, and a shake the whole ridge feels.
  const fx = makeFx();
  for (const f of [p1, p2]) {
    if (f.attack && f.attack.kind === 'special' && f.attack.t === f.attack.move.startup && !f.attack.hasHit) {
      f.attack.hasHit = true;
      const isSuper = !!f.attack.super;
      f.meter -= isSuper ? SUPER_COST : 50;
      match.projectiles.spawn(f, f.front + f.facing * 30, f.y - f.height * 0.62, f.facing, f.def.specialColor, isSuper);
      match.sparks.burst(f.front + f.facing * 30, f.y - f.height * 0.62, f.def.specialColor, isSuper ? 26 : 10, isSuper ? 9 : 5);
      if (isSuper) {
        match.superFx = { text: f.def.superName, color: f.def.specialColor, owner: f, t: 45 };
        match.hitstop.shake = 14;
        match.sparks.flash(f.front + f.facing * 30, f.y - f.height * 0.62, f.def.specialColor);
        match.storm.forceStrike();
      }
      sfx.special();
    }
  }

  resolveBodies(p1, p2);
  resolveHits(p1, p2, match.sparks, match.hitstop, fx);
  resolveProjectiles(match.projectiles, p1, p2, match.sparks, match.hitstop, fx);
  match.projectiles.update();
  match.sparks.update();
  match.dmgNums.update();
  if (match.superFx) {
    match.superFx.t--;
    if (match.superFx.t <= 0) match.superFx = null;
  }
  for (const c of [match.combo.p1, match.combo.p2]) {
    if (c.timer > 0) { c.timer--; if (c.timer === 0) c.count = 0; }
  }

  if (p1.hp <= 0 && p1.state === 'ko') endRound(p2, 'ko');
  else if (p2.hp <= 0 && p2.state === 'ko') endRound(p1, 'ko');
}

function update() {
  match.t++;
  if (match.frozen) return; // a posed screenshot holds the storm still too
  match.storm.update(match.t);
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
    // The face-off: both fighters close in from the edges of the ridge.
    match.p1.x += (420 - match.p1.x) * 0.15;
    match.p2.x += (860 - match.p2.x) * 0.15;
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
    // KO slow motion: the world crawls for the first beats of the drama.
    if (match.slowmo > 0) {
      match.slowmo--;
      if (match.t % 3 !== 0) {
        match.sparks.update();
        match.dmgNums.update();
        return;
      }
    }
    match.phaseT++;
    match.sparks.update();
    match.dmgNums.update();
    if (match.phaseT === 50) match.koDrama = null; // FINISH! gives way to K.O.!
    if (match.phaseT >= 150) {
      match.round++;
      startRound();
    }
    return;
  }
  if (match.phase === 'matchEnd') {
    match.phaseT++;
    if (match.phaseT === 50) match.koDrama = null;
    match.sparks.update();
    match.dmgNums.update();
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
  // Cinematic zoom: in on the super's owner while the banner is up,
  // in on the loser while FINISH! hangs in the air.
  const zoom = match.superFx
    ? { s: 1.06, x: match.superFx.owner.x, y: match.superFx.owner.y - 80 }
    : (match.koDrama && match.phaseT < 50
      ? { s: 1.12, x: match.koDrama.loser.x, y: match.koDrama.loser.y - 80 }
      : null);
  if (zoom) {
    ctx.translate(zoom.x, zoom.y);
    ctx.scale(zoom.s, zoom.s);
    ctx.translate(-zoom.x, -zoom.y);
  }
  if (match.phase === 'title') {
    drawTitle(ctx, match.t, match.vsCpu, match.storm);
  } else {
    drawStage(ctx, match.t, match.storm);
    match.projectiles.draw(ctx);
    drawFighter(ctx, match.p1, match.t);
    drawFighter(ctx, match.p2, match.t);
    match.sparks.draw(ctx);
    match.dmgNums.draw(ctx);
  }
  ctx.restore();
  if (match.phase === 'title') return;
  drawHUD(ctx, match);
  if (match.phase === 'intro' && match.phaseT < 50) drawFaceoff(ctx, match.p1, match.p2);
  if (match.superFx) drawSuperBanner(ctx, match.superFx);
  else if (match.koDrama && match.phaseT < 50) drawFinish(ctx);
  else if (match.banner) drawBanner(ctx, match.banner.text, match.banner.sub, match.banner.color);
  if (match.paused) drawPause(ctx);
}

function frame() {
  update();
  draw();
  endFrameInput();
  requestAnimationFrame(frame);
}

setStatus('Ridge Rumble. Two player fighting game. Press Enter to fight.');
requestAnimationFrame(frame);
