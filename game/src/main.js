// VOIDBREAKER — bootstrap, game loop and rules.
// One clear job: own the game state, run the loop, resolve collisions,
// advance waves, and decide when a run ends.
import { ARENA, BOSS, COMBO, PALETTE, PLAYER, WAVES } from './config.js';
import { clamp, createSeededRandom, distanceSquared } from './rng.js';
import {
  createInput,
  endFrameInput,
  firingHeld,
  moveVector,
  wasPressed,
} from './input.js';
import {
  createAudio,
  ensureAudio,
  playBossAlarm,
  playComboLost,
  playEnemyDie,
  playGameOver,
  playPlayerHit,
  playPowerup,
  playShoot,
  playWaveClear,
  playWaveStart,
  toggleMute,
  updateMusic,
} from './audio.js';
import {
  createParticles,
  createStarfield,
  drawArenaGrid,
  drawParticles,
  drawStarfield,
  spawnExplosion,
  spawnScoreText,
  spawnShockwave,
  spawnSparks,
  updateParticles,
} from './particles.js';
import { aimPlayer, createPlayer, drawAimReticle, drawPlayerShip, playerFireCooldown, resetPlayer, updatePlayer } from './player.js';
import { createEnemySwarm, drawEnemy, splitEnemy, startWave, updateSwarm } from './enemies.js';
import { clearBullets, createBulletPools, drawBullets, firePlayerShot, updateBullets } from './bullets.js';
import { applyPowerup, createPowerups, drawPowerups, maybeDropPowerup, powerupName, updatePowerups } from './powerups.js';
import { drawGameOverScreen, drawHud, drawPauseOverlay, drawTitleScreen } from './hud.js';
import { setupShotScene, shotFromUrl } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

function loadBestScore() {
  try {
    const saved = window.localStorage.getItem('voidbreaker-best');
    const value = saved === null ? 0 : Number.parseInt(saved, 10);
    return Number.isFinite(value) && value > 0 ? value : 0;
  } catch {
    return 0;
  }
}

function saveBestScore(score) {
  try {
    window.localStorage.setItem('voidbreaker-best', String(score));
  } catch {
    // Private mode or blocked storage: the in-session best still shows.
  }
}

export function createGame() {
  return {
    phase: 'title',
    time: 0,
    scroll: 0,
    score: 0,
    best: loadBestScore(),
    finalScore: 0,
    wave: 1,
    lives: PLAYER.startLives,
    credits: PLAYER.startCredits,
    combo: 0,
    comboTimer: 0,
    bannerText: '',
    bannerSub: '',
    bannerTimer: 0,
    waveClearTimer: 0,
    shake: 0,
    shotMode: null,
    player: createPlayer(),
    swarm: createEnemySwarm(),
    pools: createBulletPools(),
    powerups: createPowerups(),
    particles: createParticles(),
    stars: createStarfield(),
    input: createInput(canvas),
    audio: createAudio(),
    random: createSeededRandom((Math.random() * 0xffffffff) >>> 0),
  };
}

const game = createGame();

function startRun() {
  game.score = 0;
  game.wave = 1;
  game.lives = PLAYER.startLives;
  game.combo = 0;
  game.comboTimer = 0;
  game.finalScore = 0;
  game.waveClearTimer = 0;
  game.shake = 0;
  game.swarm = createEnemySwarm();
  game.pools = createBulletPools();
  game.powerups = createPowerups();
  game.particles = createParticles();
  resetPlayer(game.player);
  game.swarm.wave = 1;
  startWave(game.swarm, 1, 20261201);
  showBanner('WAVE 01', 'HOSTILES INCOMING');
  playWaveStart(game.audio);
  game.phase = 'playing';
}

function showBanner(text, sub) {
  game.bannerText = text;
  game.bannerSub = sub;
  game.bannerTimer = 2.2;
}

function awardKill(enemy) {
  if (game.comboTimer > 0) game.combo = Math.min(game.combo + 1, COMBO.maxMultiplier);
  else game.combo = 1;
  game.comboTimer = COMBO.windowSeconds;
  const points = enemy.score * game.combo;
  game.score += points;
  spawnScoreText(game.particles, enemy.x, enemy.y - 18, `+${points}`, PALETTE.combo);
}

function destroyEnemy(index, enemy) {
  game.swarm.list.splice(index, 1);
  spawnExplosion(game.particles, enemy.x, enemy.y, enemy.color, enemy.kind === 'boss' ? 60 : 26, enemy.kind === 'boss' ? 420 : 260);
  playEnemyDie(game.audio);
  awardKill(enemy);
  maybeDropPowerup(game.powerups, enemy.x, enemy.y, game.random);
  splitEnemy(game.swarm, enemy, game.random);
  if (enemy.kind === 'boss') {
    game.shake = 14;
    spawnShockwave(game.particles, enemy.x, enemy.y, BOSS.boss);
    showBanner('VOIDMAW DESTROYED', `BONUS ${BOSS.score * game.combo}`);
  }
}

function damagePlayer() {
  const player = game.player;
  if (player.invulnerable > 0 || game.phase !== 'playing') return;
  if (player.shieldTimer > 0) {
    player.shieldTimer = 0;
    player.invulnerable = 1.2;
    spawnSparks(game.particles, player.x, player.y, PALETTE.powerShield, 18);
    playPlayerHit(game.audio);
    return;
  }
  game.lives -= 1;
  game.combo = 0;
  game.comboTimer = 0;
  game.shake = 12;
  spawnExplosion(game.particles, player.x, player.y, PALETTE.player, 34, 320);
  playPlayerHit(game.audio);
  playComboLost(game.audio);
  clearBullets(game.pools);
  if (game.lives <= 0) endRun();
  else player.invulnerable = PLAYER.invulnerableSeconds;
}

function endRun() {
  game.phase = 'gameover';
  game.finalScore = game.score;
  if (game.score > game.best) {
    game.best = game.score;
    saveBestScore(game.score);
  }
  playGameOver(game.audio);
}

function restartFromGameOver() {
  if (game.credits > 0) game.credits -= 1;
  else game.credits = PLAYER.startCredits;
  startRun();
}

function advanceWaveIfCleared(dt) {
  if (game.swarm.list.length > 0 || game.swarm.spawnQueue.length > 0) return;
  if (game.waveClearTimer <= 0) {
    const bonus = WAVES.clearBonus * game.wave;
    game.score += bonus;
    showBanner('WAVE CLEAR', `BONUS +${bonus}`);
    playWaveClear(game.audio);
    game.waveClearTimer = 1.8;
    return;
  }
  game.waveClearTimer -= dt;
  if (game.waveClearTimer > 0) return;
  game.wave += 1;
  game.swarm.wave = game.wave;
  startWave(game.swarm, game.wave, 20261201 + game.wave);
  if (game.wave % WAVES.bossEvery === 0) {
    showBanner('WARNING', `${BOSS.name} APPROACHES`);
    playBossAlarm(game.audio);
  } else {
    showBanner(`WAVE ${String(game.wave).padStart(2, '0')}`, 'HOSTILES INCOMING');
  }
}

function checkBulletHits() {
  const { player, enemy } = game.pools;
  for (let bi = player.length - 1; bi >= 0; bi--) {
    const bullet = player[bi];
    let consumed = false;
    for (let ei = game.swarm.list.length - 1; ei >= 0; ei--) {
      const foe = game.swarm.list[ei];
      const reach = bullet.radius + foe.radius;
      if (distanceSquared(bullet.x, bullet.y, foe.x, foe.y) < reach * reach) {
        foe.hp -= 1;
        foe.flash = 0.12;
        spawnSparks(game.particles, bullet.x, bullet.y, foe.color, 4);
        player.splice(bi, 1);
        consumed = true;
        if (foe.hp <= 0) destroyEnemy(ei, foe);
        break;
      }
    }
    if (consumed) continue;
  }
  const ship = game.player;
  for (let i = enemy.length - 1; i >= 0; i--) {
    const bullet = enemy[i];
    const reach = bullet.radius + ship.radius - 3;
    if (distanceSquared(bullet.x, bullet.y, ship.x, ship.y) < reach * reach) {
      enemy.splice(i, 1);
      damagePlayer();
      if (game.phase !== 'playing') return;
    }
  }
}

function checkShipCollisions() {
  const ship = game.player;
  for (let ei = game.swarm.list.length - 1; ei >= 0; ei--) {
    const foe = game.swarm.list[ei];
    const reach = foe.radius + ship.radius - 4;
    if (distanceSquared(foe.x, foe.y, ship.x, ship.y) < reach * reach) {
      if (foe.kind === 'boss') {
        damagePlayer();
        if (game.phase !== 'playing') return;
        continue;
      }
      destroyEnemy(ei, foe);
      damagePlayer();
      if (game.phase !== 'playing') return;
    }
  }
  for (let i = game.powerups.list.length - 1; i >= 0; i--) {
    const p = game.powerups.list[i];
    const reach = p.radius + ship.radius;
    if (distanceSquared(p.x, p.y, ship.x, ship.y) < reach * reach) {
      game.powerups.list.splice(i, 1);
      applyPowerup(ship, p.kind, game);
      spawnScoreText(game.particles, ship.x, ship.y - 26, powerupName(p.kind), '#ffffff');
      playPowerup(game.audio);
    }
  }
}

function updatePlaying(dt) {
  const { input, player } = game;
  aimPlayer(player, input.mouseX, input.mouseY);
  updatePlayer(player, moveVector(input), dt, game.particles);
  if (firingHeld(input) && player.fireTimer <= 0) {
    player.fireTimer = playerFireCooldown(player);
    firePlayerShot(game.pools, player.x, player.y, player.angle, player.spreadTimer > 0);
    playShoot(game.audio);
  }
  updateSwarm(game.swarm, dt, game.time, player, game.pools, game.random, () => {});
  updateBullets(game.pools, dt, ARENA.width, ARENA.height);
  updatePowerups(game.powerups, dt, game.time, player);
  checkBulletHits();
  if (game.phase === 'playing') checkShipCollisions();
  if (game.phase !== 'playing') return;
  if (game.comboTimer > 0) {
    game.comboTimer -= dt;
    if (game.comboTimer <= 0) game.combo = 0;
  }
  game.bannerTimer = Math.max(0, game.bannerTimer - dt);
  advanceWaveIfCleared(dt);
  updateMusic(game.audio, dt, true);
}

function handleActions() {
  const { input } = game;
  if (wasPressed(input, 'KeyM')) toggleMute(game.audio);
  if (game.phase === 'title') {
    if (wasPressed(input, 'Enter') || wasPressed(input, 'MouseClick') || wasPressed(input, 'Space')) {
      ensureAudio(game.audio);
      startRun();
    }
    return;
  }
  if (game.phase === 'playing') {
    if (wasPressed(input, 'KeyP')) game.phase = 'paused';
    if (wasPressed(input, 'KeyR')) startRun();
    return;
  }
  if (game.phase === 'paused') {
    if (wasPressed(input, 'KeyP') || wasPressed(input, 'Enter')) game.phase = 'playing';
    if (wasPressed(input, 'KeyR')) startRun();
    return;
  }
  if (game.phase === 'gameover') {
    if (wasPressed(input, 'Enter') || wasPressed(input, 'MouseClick') || wasPressed(input, 'Space')) {
      ensureAudio(game.audio);
      restartFromGameOver();
    }
  }
}

function update(dt) {
  game.time += dt;
  game.scroll += dt;
  game.shake = Math.max(0, game.shake - dt * 30);
  handleActions();
  if (game.phase === 'playing') updatePlaying(dt);
  else updateMusic(game.audio, dt, false);
  if (game.phase !== 'paused') updateParticles(game.particles, dt);
  endFrameInput(game.input);
}

function render() {
  ctx.save();
  ctx.fillStyle = PALETTE.background;
  ctx.fillRect(0, 0, ARENA.width, ARENA.height);
  if (game.shake > 0) {
    ctx.translate((Math.random() - 0.5) * game.shake, (Math.random() - 0.5) * game.shake);
  }
  drawArenaGrid(ctx);
  drawStarfield(ctx, game.stars, game.time, game.scroll);
  drawPowerups(ctx, game.powerups, game.time);
  for (const foe of game.swarm.list) drawEnemy(ctx, foe, game.time);
  drawBullets(ctx, game.pools);
  drawParticles(ctx, game.particles);
  if (game.phase !== 'title') {
    drawPlayerShip(ctx, game.player, game.time);
    if (game.phase === 'playing' && game.input.mouseSeen) drawAimReticle(ctx, game.input.mouseX, game.input.mouseY);
  }
  ctx.restore();
  if (game.phase === 'title') drawTitleScreen(ctx, game, game.time);
  else if (game.phase === 'gameover') drawGameOverScreen(ctx, game, game.time);
  else {
    drawHud(ctx, game);
    if (game.phase === 'paused') drawPauseOverlay(ctx);
  }
}

let lastTime = 0;
let shotReady = false;

function frame(timestamp) {
  const dt = Math.min(0.033, Math.max(0, (timestamp - lastTime) / 1000 || 0.016));
  lastTime = timestamp;
  update(dt);
  render();
  if (game.shotMode && !shotReady) {
    shotReady = true;
    window.__shotReady = true;
  }
  requestAnimationFrame(frame);
}

function boot() {
  const shot = shotFromUrl(window.location);
  if (shot) {
    setupShotScene(game, shot);
    game.best = Math.max(game.best, game.score);
  }
  window.__voidbreaker = { game };
  window.__shotReady = false;
  canvas.addEventListener('mousedown', () => ensureAudio(game.audio));
  window.addEventListener('keydown', () => ensureAudio(game.audio), { once: true });
  requestAnimationFrame(frame);
}

boot();
