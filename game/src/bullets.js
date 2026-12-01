// VOIDBREAKER — bullets, player and enemy.
// One clear job: the two bullet pools, their motion and their drawing.
import { BULLET, PALETTE } from './config.js';

export function createBulletPools() {
  return { player: [], enemy: [] };
}

export function firePlayerShot(pools, x, y, angle, spread) {
  if (pools.player.length >= BULLET.maxPlayerBullets) return;
  const angles = spread ? [-0.16, 0, 0.16] : [0];
  for (const offset of angles) {
    const a = angle + offset;
    pools.player.push({
      x: x + Math.cos(a) * 20,
      y: y + Math.sin(a) * 20,
      vx: Math.cos(a) * BULLET.playerSpeed,
      vy: Math.sin(a) * BULLET.playerSpeed,
      radius: BULLET.playerRadius,
      life: 1.6,
    });
  }
}

export function fireEnemyShot(pools, x, y, angle, speed = BULLET.enemySpeed) {
  pools.enemy.push({
    x,
    y,
    vx: Math.cos(angle) * speed,
    vy: Math.sin(angle) * speed,
    radius: BULLET.enemyRadius,
    life: 6,
  });
}

export function fireEnemySpread(pools, x, y, baseAngle, count, spreadAngle) {
  for (let i = 0; i < count; i++) {
    const t = count === 1 ? 0 : (i / (count - 1) - 0.5) * 2;
    fireEnemyShot(pools, x, y, baseAngle + t * spreadAngle);
  }
}

export function updateBullets(pools, dt, width, height) {
  for (const list of [pools.player, pools.enemy]) {
    for (let i = list.length - 1; i >= 0; i--) {
      const b = list[i];
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.life -= dt;
      if (b.life <= 0 || b.x < -20 || b.x > width + 20 || b.y < -20 || b.y > height + 20) {
        list.splice(i, 1);
      }
    }
  }
}

export function drawBullets(ctx, pools) {
  ctx.save();
  ctx.shadowColor = PALETTE.bullet;
  ctx.shadowBlur = 10;
  ctx.strokeStyle = 'rgba(255, 228, 94, 0.55)';
  ctx.lineWidth = 2;
  for (const b of pools.player) {
    ctx.beginPath();
    ctx.moveTo(b.x - b.vx * 0.022, b.y - b.vy * 0.022);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
  }
  ctx.fillStyle = PALETTE.bullet;
  for (const b of pools.player) {
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fffbe0';
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.radius * 0.45, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.bullet;
  }
  ctx.shadowColor = PALETTE.danger;
  ctx.shadowBlur = 10;
  ctx.fillStyle = '#ff7a9e';
  for (const b of pools.enemy) {
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffd7e0';
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.radius * 0.45, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ff7a9e';
  }
  ctx.restore();
}

export function clearBullets(pools) {
  pools.player.length = 0;
  pools.enemy.length = 0;
}
