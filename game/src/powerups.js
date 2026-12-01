// VOIDBREAKER — power-ups.
// One clear job: drops that fall, drift and grant timed ship upgrades.
import { ARENA, PALETTE, POWERUP } from './config.js';
import { clamp } from './rng.js';

export const POWERUP_KINDS = ['spread', 'rapid', 'shield', 'life'];

export function createPowerups() {
  return { list: [] };
}

export function maybeDropPowerup(powerups, x, y, random) {
  if (random() >= POWERUP.dropChance) return;
  const kind = random() < POWERUP.lifeChance ? 'life' : POWERUP_KINDS[Math.floor(random() * 3)];
  powerups.list.push({
    kind,
    x: clamp(x, 30, ARENA.width - 30),
    y,
    vy: POWERUP.fallSpeed,
    radius: POWERUP.radius,
    seed: random() * Math.PI * 2,
  });
}

export function dropPowerupAt(powerups, x, y, kind) {
  powerups.list.push({ kind, x, y, vy: POWERUP.fallSpeed, radius: POWERUP.radius, seed: 0 });
}

export function updatePowerups(powerups, dt, time, player) {
  for (let i = powerups.list.length - 1; i >= 0; i--) {
    const p = powerups.list[i];
    p.y += p.vy * dt;
    p.x += Math.sin(time * 2 + p.seed) * 18 * dt;
    // A nearby drop drifts toward the ship: a small kindness that keeps
    // the flow going instead of making the player chase every pickup.
    if (player) {
      const dx = player.x - p.x;
      const dy = player.y - p.y;
      const dist = Math.hypot(dx, dy);
      if (dist > 1 && dist < 120) {
        p.x += (dx / dist) * 150 * dt;
        p.y += (dy / dist) * 150 * dt;
      }
    }
    if (p.y > ARENA.height + 30) powerups.list.splice(i, 1);
  }
}

export function applyPowerup(player, kind, game) {
  if (kind === 'spread') player.spreadTimer = POWERUP.spreadSeconds;
  if (kind === 'rapid') player.rapidTimer = POWERUP.rapidSeconds;
  if (kind === 'shield') player.shieldTimer = POWERUP.shieldSeconds;
  if (kind === 'life') game.lives = Math.min(game.lives + 1, 5);
}

export function powerupColor(kind) {
  if (kind === 'spread') return PALETTE.powerSpread;
  if (kind === 'rapid') return PALETTE.powerRapid;
  if (kind === 'shield') return PALETTE.powerShield;
  return PALETTE.powerLife;
}

export function powerupLabel(kind) {
  if (kind === 'spread') return 'S';
  if (kind === 'rapid') return 'R';
  if (kind === 'shield') return 'H';
  return '+';
}

export function powerupName(kind) {
  if (kind === 'spread') return 'SPREAD SHOT';
  if (kind === 'rapid') return 'RAPID FIRE';
  if (kind === 'shield') return 'SHIELD';
  return 'EXTRA LIFE';
}

export function drawPowerups(ctx, powerups, time) {
  for (const p of powerups.list) {
    const color = powerupColor(p.kind);
    const pulse = 1 + 0.12 * Math.sin(time * 6 + p.seed);
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.scale(pulse, pulse);
    ctx.shadowColor = color;
    ctx.shadowBlur = 16;
    ctx.fillStyle = 'rgba(5, 6, 15, 0.9)';
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, p.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.fillStyle = color;
    ctx.font = 'bold 17px "Courier New", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(powerupLabel(p.kind), 0, 1);
    ctx.restore();
  }
}
