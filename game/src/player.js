// VOIDBREAKER — the player ship.
// One clear job: the ship's movement, aim, fire timing and drawing.
import { ARENA, PALETTE, PLAYER } from './config.js';
import { clamp } from './rng.js';
import { spawnThruster } from './particles.js';

export function createPlayer() {
  return {
    x: ARENA.width / 2,
    y: ARENA.height - 120,
    vx: 0,
    vy: 0,
    angle: -Math.PI / 2,
    radius: PLAYER.radius,
    fireTimer: 0,
    invulnerable: 0,
    spreadTimer: 0,
    rapidTimer: 0,
    shieldTimer: 0,
    alive: true,
    thrust: 0,
  };
}

export function resetPlayer(player) {
  const fresh = createPlayer();
  Object.assign(player, fresh);
}

export function aimPlayer(player, mouseX, mouseY) {
  player.angle = Math.atan2(mouseY - player.y, mouseX - player.x);
}

export function updatePlayer(player, move, dt, particles) {
  player.vx += move.x * PLAYER.accel * dt;
  player.vy += move.y * PLAYER.accel * dt;
  player.vx *= Math.pow(PLAYER.drag, dt * 60);
  player.vy *= Math.pow(PLAYER.drag, dt * 60);
  const speed = Math.hypot(player.vx, player.vy);
  if (speed > PLAYER.maxSpeed) {
    player.vx = (player.vx / speed) * PLAYER.maxSpeed;
    player.vy = (player.vy / speed) * PLAYER.maxSpeed;
  }
  player.x = clamp(player.x + player.vx * dt, PLAYER.radius, ARENA.width - PLAYER.radius);
  player.y = clamp(player.y + player.vy * dt, PLAYER.radius + 64, ARENA.height - PLAYER.radius);
  player.fireTimer = Math.max(0, player.fireTimer - dt);
  player.invulnerable = Math.max(0, player.invulnerable - dt);
  player.spreadTimer = Math.max(0, player.spreadTimer - dt);
  player.rapidTimer = Math.max(0, player.rapidTimer - dt);
  player.shieldTimer = Math.max(0, player.shieldTimer - dt);
  player.thrust = Math.min(1, Math.hypot(move.x, move.y) + 0.25);
  if (player.thrust > 0.3) {
    const backX = player.x - Math.cos(player.angle) * PLAYER.radius;
    const backY = player.y - Math.sin(player.angle) * PLAYER.radius;
    spawnThruster(particles, backX, backY, PALETTE.player);
  }
}

export function playerFireCooldown(player) {
  return player.rapidTimer > 0 ? PLAYER.rapidFireCooldown : PLAYER.fireCooldown;
}

export function drawPlayerShip(ctx, player, time) {
  if (player.invulnerable > 0 && Math.floor(time * 14) % 2 === 0) return;
  const { x, y, angle } = player;
  ctx.save();
  ctx.translate(x, y);
  // Bank the ship slightly into lateral slides, so fast strafes read.
  ctx.rotate(angle + clamp(player.vx / 2400, -0.18, 0.18));
  ctx.shadowColor = PALETTE.player;
  ctx.shadowBlur = 18;
  ctx.fillStyle = PALETTE.player;
  ctx.beginPath();
  ctx.moveTo(20, 0);
  ctx.lineTo(-14, -12);
  ctx.lineTo(-8, 0);
  ctx.lineTo(-14, 12);
  ctx.closePath();
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = PALETTE.playerCore;
  ctx.beginPath();
  ctx.moveTo(10, 0);
  ctx.lineTo(-6, -5);
  ctx.lineTo(-3, 0);
  ctx.lineTo(-6, 5);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  if (player.shieldTimer > 0) {
    ctx.save();
    ctx.strokeStyle = PALETTE.powerShield;
    ctx.globalAlpha = 0.55 + 0.3 * Math.sin(time * 6);
    ctx.lineWidth = 2.5;
    ctx.shadowColor = PALETTE.powerShield;
    ctx.shadowBlur = 14;
    ctx.beginPath();
    ctx.arc(x, y, PLAYER.radius + 10, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
}

export function drawAimReticle(ctx, mouseX, mouseY) {
  ctx.save();
  ctx.strokeStyle = 'rgba(232, 251, 255, 0.65)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(mouseX, mouseY, 10, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(mouseX - 15, mouseY);
  ctx.lineTo(mouseX - 6, mouseY);
  ctx.moveTo(mouseX + 6, mouseY);
  ctx.lineTo(mouseX + 15, mouseY);
  ctx.moveTo(mouseX, mouseY - 15);
  ctx.lineTo(mouseX, mouseY - 6);
  ctx.moveTo(mouseX, mouseY + 6);
  ctx.lineTo(mouseX, mouseY + 15);
  ctx.stroke();
  ctx.restore();
}
