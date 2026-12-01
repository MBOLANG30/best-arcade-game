// VOIDBREAKER — particles, starfield and floating score text.
// One clear job: everything that sparkles, drifts or pops, drawn in neon.
import { ARENA, PALETTE } from './config.js';
import { createSeededRandom, randomRange } from './rng.js';

export function createStarfield(count = 130, seed = 7) {
  const random = createSeededRandom(seed);
  const stars = [];
  for (let i = 0; i < count; i++) {
    stars.push({
      x: random() * ARENA.width,
      y: random() * ARENA.height,
      layer: 1 + Math.floor(random() * 3),
      size: 0.6 + random() * 1.8,
      twinkle: random() * Math.PI * 2,
    });
  }
  return stars;
}

export function drawStarfield(ctx, stars, time, scroll) {
  for (const star of stars) {
    const speed = star.layer * 14;
    const y = (star.y + scroll * speed) % ARENA.height;
    const alpha = 0.35 + 0.4 * Math.abs(Math.sin(time * 1.7 + star.twinkle));
    ctx.globalAlpha = alpha;
    ctx.fillStyle = star.layer === 3 ? '#bfe9ff' : '#5f8fc9';
    ctx.fillRect(star.x, y, star.size, star.size);
  }
  ctx.globalAlpha = 1;
}

export function createParticles() {
  return { list: [], texts: [] };
}

export function spawnExplosion(particles, x, y, color, count = 26, power = 260) {
  for (let i = 0; i < count; i++) {
    const angle = Math.random() * Math.PI * 2;
    const speed = randomRange(Math.random, 40, power);
    particles.list.push({
      x, y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      life: randomRange(Math.random, 0.35, 0.8),
      maxLife: 0.8,
      size: randomRange(Math.random, 1.5, 4.5),
      color,
      drag: 0.92,
    });
  }
}

export function spawnThruster(particles, x, y, color) {
  particles.list.push({
    x: x + randomRange(Math.random, -3, 3),
    y: y + randomRange(Math.random, -2, 2),
    vx: randomRange(Math.random, -25, 25),
    vy: randomRange(Math.random, 60, 140),
    life: 0.28,
    maxLife: 0.28,
    size: randomRange(Math.random, 1.5, 3),
    color,
    drag: 0.94,
  });
}

export function spawnSparks(particles, x, y, color, count = 10) {
  for (let i = 0; i < count; i++) {
    const angle = Math.random() * Math.PI * 2;
    const speed = randomRange(Math.random, 80, 320);
    particles.list.push({
      x, y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      life: randomRange(Math.random, 0.15, 0.4),
      maxLife: 0.4,
      size: randomRange(Math.random, 1, 2.5),
      color,
      drag: 0.9,
    });
  }
}

export function spawnShockwave(particles, x, y, color) {
  particles.list.push({
    x, y,
    vx: 0,
    vy: 0,
    life: 0.6,
    maxLife: 0.6,
    size: 12,
    color,
    drag: 1,
    ring: true,
  });
}

export function spawnScoreText(particles, x, y, text, color = PALETTE.hudText) {
  particles.texts.push({ x, y, text, color, life: 1.0, maxLife: 1.0 });
}

export function updateParticles(particles, dt) {
  for (let i = particles.list.length - 1; i >= 0; i--) {
    const p = particles.list[i];
    p.life -= dt;
    if (p.life <= 0) {
      particles.list.splice(i, 1);
      continue;
    }
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vx *= p.drag;
    p.vy *= p.drag;
    if (p.ring) p.size += 520 * dt;
  }
  for (let i = particles.texts.length - 1; i >= 0; i--) {
    const t = particles.texts[i];
    t.life -= dt;
    t.y -= 42 * dt;
    if (t.life <= 0) particles.texts.splice(i, 1);
  }
}

export function drawParticles(ctx, particles) {
  for (const p of particles.list) {
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    if (p.ring) {
      ctx.strokeStyle = p.color;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.stroke();
      continue;
    }
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.textAlign = 'center';
  ctx.font = 'bold 16px "Courier New", monospace';
  for (const t of particles.texts) {
    ctx.globalAlpha = Math.max(0, t.life / t.maxLife);
    ctx.fillStyle = t.color;
    ctx.fillText(t.text, t.x, t.y);
  }
  ctx.globalAlpha = 1;
}

export function drawArenaGrid(ctx) {
  ctx.strokeStyle = PALETTE.grid;
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let x = 0; x <= ARENA.width; x += 64) {
    ctx.moveTo(x + 0.5, 0);
    ctx.lineTo(x + 0.5, ARENA.height);
  }
  for (let y = 0; y <= ARENA.height; y += 64) {
    ctx.moveTo(0, y + 0.5);
    ctx.lineTo(ARENA.width, y + 0.5);
  }
  ctx.stroke();
  const glow = ctx.createRadialGradient(
    ARENA.width / 2, ARENA.height / 2, 80,
    ARENA.width / 2, ARENA.height / 2, 720,
  );
  glow.addColorStop(0, 'rgba(40, 20, 90, 0.25)');
  glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, ARENA.width, ARENA.height);
}
