// VOIDBREAKER — enemies, waves and the boss.
// One clear job: every hostile ship, how waves are built, and the VOIDMAW
// boss that arrives every fifth wave.
import { ARENA, BOSS, ENEMY, WAVES } from './config.js';
import { clamp, createSeededRandom, randomRange, shuffleInPlace } from './rng.js';
import { fireEnemyShot, fireEnemySpread } from './bullets.js';

export function createEnemySwarm() {
  return { list: [], spawnQueue: [], spawnTimer: 0, boss: null, bossBullets: 0 };
}

export function buildWaveQueue(wave, random) {
  const queue = [];
  const total = WAVES.baseCount + wave * WAVES.perWave;
  for (let i = 0; i < total; i++) {
    let kind = 'drifter';
    const roll = random();
    if (wave >= 2 && roll < 0.3) kind = 'weaver';
    else if (wave >= 3 && roll < 0.5) kind = 'splitter';
    else if (wave >= 4 && roll < 0.65) kind = 'orbiter';
    queue.push(kind);
  }
  if (wave % WAVES.bossEvery === 0) queue.push('boss');
  // Shuffle the spawn order so each wave reads differently, while the
  // boss (if any) always arrives last.
  const hasBoss = queue[queue.length - 1] === 'boss';
  if (hasBoss) queue.pop();
  shuffleInPlace(random, queue);
  if (hasBoss) queue.push('boss');
  return queue;
}

function spawnEdgePosition(random) {
  const side = Math.floor(random() * 3);
  if (side === 0) return { x: randomRange(random, 60, ARENA.width - 60), y: -30 };
  if (side === 1) return { x: -30, y: randomRange(random, 90, 320) };
  return { x: ARENA.width + 30, y: randomRange(random, 90, 320) };
}

export function spawnEnemy(swarm, kind, random, wave) {
  const pos = spawnEdgePosition(random);
  const spec = ENEMY[kind];
  const hpBonus = Math.floor((wave - 1) / 4);
  swarm.list.push({
    kind,
    x: pos.x,
    y: pos.y,
    vx: 0,
    vy: 0,
    radius: spec.radius,
    hp: spec.hp + hpBonus,
    maxHp: spec.hp + hpBonus,
    speed: spec.speed * (1 + Math.min(0.5, wave * 0.03)),
    score: spec.score,
    color: spec.color,
    angle: Math.PI / 2,
    seed: random() * Math.PI * 2,
    fireTimer: randomRange(random, 1.2, 2.6),
    orbitAngle: random() * Math.PI * 2,
    flash: 0,
  });
}

export function spawnBoss(swarm, wave) {
  const hp = BOSS.hp + (wave / WAVES.bossEvery - 1) * 40;
  swarm.boss = {
    kind: 'boss',
    x: ARENA.width / 2,
    y: 150,
    vx: 60,
    vy: 0,
    radius: BOSS.radius,
    hp,
    maxHp: hp,
    speed: 60,
    score: BOSS.score,
    color: BOSS.boss,
    angle: Math.PI / 2,
    seed: 0,
    fireTimer: 1.5,
    spiralTimer: 0,
    spiralAngle: 0,
    burstTimer: 2,
    flash: 0,
    phase: 0,
  };
  swarm.list.push(swarm.boss);
}

export function startWave(swarm, wave, seed) {
  swarm.wave = wave;
  const random = createSeededRandom(seed * 7919 + wave * 131);
  swarm.spawnQueue = buildWaveQueue(wave, random);
  swarm.spawnTimer = 0.4;
}

export function updateSwarm(swarm, dt, time, player, pools, random, onBossDefeated) {
  if (swarm.spawnQueue.length > 0) {
    swarm.spawnTimer -= dt;
    if (swarm.spawnTimer <= 0) {
      swarm.spawnTimer = WAVES.spawnInterval;
      const kind = swarm.spawnQueue.shift();
      if (kind === 'boss') spawnBoss(swarm, swarm.wave);
      else spawnEnemy(swarm, kind, random, swarm.wave);
    }
  }
  for (let i = swarm.list.length - 1; i >= 0; i--) {
    const e = swarm.list[i];
    e.flash = Math.max(0, e.flash - dt);
    updateEnemyMotion(e, dt, time, player);
    if (e.kind === 'weaver' || e.kind === 'orbiter') {
      e.fireTimer -= dt;
      if (e.fireTimer <= 0 && e.y > 40 && e.y < ARENA.height - 40) {
        e.fireTimer = randomRange(random, 1.8, 3.0);
        const angle = Math.atan2(player.y - e.y, player.x - e.x);
        fireEnemyShot(pools, e.x, e.y, angle);
      }
    }
    if (e.kind === 'boss') updateBossAttacks(e, dt, player, pools);
  }
  if (swarm.boss && swarm.boss.hp <= 0) {
    swarm.boss = null;
    if (onBossDefeated) onBossDefeated();
  }
}

function updateEnemyMotion(e, dt, time, player) {
  if (e.kind === 'drifter' || e.kind === 'shard') {
    const angle = Math.atan2(player.y - e.y, player.x - e.x);
    e.vx += Math.cos(angle) * e.speed * 2.4 * dt;
    e.vy += Math.sin(angle) * e.speed * 2.4 * dt;
    const speed = Math.hypot(e.vx, e.vy);
    if (speed > e.speed) {
      e.vx = (e.vx / speed) * e.speed;
      e.vy = (e.vy / speed) * e.speed;
    }
    e.x += e.vx * dt;
    e.y += e.vy * dt;
    e.angle = Math.atan2(e.vy, e.vx);
  } else if (e.kind === 'weaver') {
    e.y += e.speed * 0.7 * dt;
    e.x += Math.sin(time * 2.2 + e.seed) * 130 * dt;
    e.angle = Math.PI / 2 + Math.sin(time * 2.2 + e.seed) * 0.4;
    if (e.y > ARENA.height - 120) e.y = 90;
  } else if (e.kind === 'splitter') {
    const angle = Math.atan2(player.y - e.y, player.x - e.x);
    e.vx += Math.cos(angle) * e.speed * 1.6 * dt;
    e.vy += Math.sin(angle) * e.speed * 1.6 * dt;
    const speed = Math.hypot(e.vx, e.vy);
    if (speed > e.speed) {
      e.vx = (e.vx / speed) * e.speed;
      e.vy = (e.vy / speed) * e.speed;
    }
    e.x += e.vx * dt;
    e.y += e.vy * dt;
    e.angle = time * 2 + e.seed;
  } else if (e.kind === 'orbiter') {
    e.orbitAngle += dt * 1.4;
    const targetX = player.x + Math.cos(e.orbitAngle) * 210;
    const targetY = player.y + Math.sin(e.orbitAngle) * 210;
    e.x += (targetX - e.x) * 1.8 * dt;
    e.y += (targetY - e.y) * 1.8 * dt;
    e.angle = e.orbitAngle + Math.PI / 2;
  } else if (e.kind === 'boss') {
    e.x += e.vx * dt;
    if (e.x < 140 || e.x > ARENA.width - 140) e.vx *= -1;
    e.y = 150 + Math.sin(time * 0.9) * 46;
    e.angle = Math.PI / 2;
  }
  e.x = clamp(e.x, -60, ARENA.width + 60);
  e.y = clamp(e.y, -60, ARENA.height + 60);
}

function updateBossAttacks(boss, dt, player, pools) {
  boss.spiralTimer -= dt;
  if (boss.spiralTimer <= 0) {
    boss.spiralTimer = BOSS.spiralInterval;
    boss.spiralAngle += 0.55;
    for (let i = 0; i < BOSS.turretCount; i++) {
      const angle = boss.spiralAngle + (i * Math.PI * 2) / BOSS.turretCount;
      fireEnemyShot(pools, boss.x, boss.y + 20, angle, 210);
    }
  }
  boss.burstTimer -= dt;
  if (boss.burstTimer <= 0) {
    boss.burstTimer = BOSS.burstInterval;
    const angle = Math.atan2(player.y - boss.y, player.x - boss.x);
    fireEnemySpread(pools, boss.x, boss.y + 30, angle, 5, 0.5);
  }
}

export function splitEnemy(swarm, enemy, random) {
  if (enemy.kind !== 'splitter') return;
  for (let i = 0; i < 2; i++) {
    const angle = random() * Math.PI * 2;
    swarm.list.push({
      kind: 'shard',
      x: enemy.x + Math.cos(angle) * 20,
      y: enemy.y + Math.sin(angle) * 20,
      vx: Math.cos(angle) * 160,
      vy: Math.sin(angle) * 160,
      radius: ENEMY.shard.radius,
      hp: 1,
      maxHp: 1,
      speed: ENEMY.shard.speed,
      score: ENEMY.shard.score,
      color: ENEMY.shard.color,
      angle,
      seed: random() * Math.PI * 2,
      fireTimer: 0,
      orbitAngle: 0,
      flash: 0,
    });
  }
}

export function drawEnemy(ctx, e, time) {
  ctx.save();
  ctx.translate(e.x, e.y);
  ctx.rotate(e.angle);
  const flash = e.flash > 0;
  ctx.shadowColor = e.color;
  ctx.shadowBlur = 14;
  ctx.fillStyle = flash ? '#ffffff' : e.color;
  ctx.strokeStyle = flash ? '#ffffff' : e.color;
  ctx.lineWidth = 2;
  if (e.kind === 'drifter') drawDrifterShape(ctx, e.radius);
  else if (e.kind === 'weaver') drawWeaverShape(ctx, e.radius, time);
  else if (e.kind === 'splitter') drawSplitterShape(ctx, e.radius, time);
  else if (e.kind === 'shard') drawShardShape(ctx, e.radius);
  else if (e.kind === 'orbiter') drawOrbiterShape(ctx, e.radius, time);
  else if (e.kind === 'boss') drawBossShape(ctx, e.radius, time);
  ctx.restore();
  if (e.maxHp > 2 && e.hp < e.maxHp && e.kind !== 'boss') {
    ctx.fillStyle = 'rgba(255,255,255,0.25)';
    ctx.fillRect(e.x - 18, e.y - e.radius - 12, 36, 4);
    ctx.fillStyle = e.color;
    ctx.fillRect(e.x - 18, e.y - e.radius - 12, 36 * (e.hp / e.maxHp), 4);
  }
}

function drawDrifterShape(ctx, r) {
  ctx.beginPath();
  ctx.moveTo(r, 0);
  ctx.lineTo(-r * 0.7, -r * 0.8);
  ctx.lineTo(-r * 0.3, 0);
  ctx.lineTo(-r * 0.7, r * 0.8);
  ctx.closePath();
  ctx.fill();
}

function drawWeaverShape(ctx, r, time) {
  const wobble = Math.sin(time * 5) * 0.15;
  ctx.beginPath();
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 + wobble;
    const px = Math.cos(a) * r;
    const py = Math.sin(a) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#05060f';
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.35, 0, Math.PI * 2);
  ctx.fill();
}

function drawSplitterShape(ctx, r, time) {
  ctx.rotate(Math.sin(time * 3) * 0.2);
  ctx.beginPath();
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const px = Math.cos(a) * r;
    const py = Math.sin(a) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#05060f';
  ctx.beginPath();
  ctx.moveTo(-r * 0.6, 0);
  ctx.lineTo(r * 0.6, 0);
  ctx.moveTo(0, -r * 0.6);
  ctx.lineTo(0, r * 0.6);
  ctx.stroke();
}

function drawShardShape(ctx, r) {
  ctx.beginPath();
  ctx.moveTo(r, 0);
  ctx.lineTo(0, -r);
  ctx.lineTo(-r, 0);
  ctx.lineTo(0, r);
  ctx.closePath();
  ctx.fill();
}

function drawOrbiterShape(ctx, r, time) {
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#05060f';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.55, 0, Math.PI * 2);
  ctx.stroke();
  const a = time * 4;
  ctx.fillStyle = '#e8fbff';
  ctx.beginPath();
  ctx.arc(Math.cos(a) * r * 0.55, Math.sin(a) * r * 0.55, 3, 0, Math.PI * 2);
  ctx.fill();
}

function drawBossShape(ctx, r, time) {
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + time * 0.4;
    const outer = i % 2 === 0 ? r : r * 0.72;
    const px = Math.cos(a) * outer;
    const py = Math.sin(a) * outer;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#05060f';
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.45, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ff2e63';
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.45 * (0.7 + 0.3 * Math.sin(time * 6)), 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.16, 0, Math.PI * 2);
  ctx.fill();
}
