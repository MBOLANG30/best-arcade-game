// VOIDBREAKER — the HUD and the title / pause / game-over screens.
// One clear job: everything the player reads on the one arcade screen:
// score big at the top, lives and credits in a corner, the wave number,
// combo, boss health, and the menu and game-over screens.
import { ARENA, BOSS, PALETTE, PLAYER } from './config.js';

const FONT = '"Courier New", monospace';

export function drawHud(ctx, game) {
  const { width } = ARENA;
  ctx.save();
  ctx.textBaseline = 'alphabetic';
  // Wave number, top left.
  ctx.textAlign = 'left';
  ctx.fillStyle = PALETTE.hudDim;
  ctx.font = `bold 15px ${FONT}`;
  ctx.fillText('WAVE', 28, 34);
  ctx.fillStyle = PALETTE.hudText;
  ctx.font = `bold 30px ${FONT}`;
  ctx.fillText(String(game.wave).padStart(2, '0'), 28, 62);
  ctx.fillStyle = PALETTE.hudDim;
  ctx.font = `bold 13px ${FONT}`;
  const hostilesLeft = game.swarm.list.length + game.swarm.spawnQueue.length;
  ctx.fillText(`HOSTILES ${hostilesLeft}`, 28, 84);

  // Score, big, top centre.
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.hudDim;
  ctx.font = `bold 15px ${FONT}`;
  ctx.fillText('SCORE', width / 2, 30);
  ctx.fillStyle = PALETTE.hudText;
  ctx.font = `bold 40px ${FONT}`;
  ctx.shadowColor = '#40e0ff';
  ctx.shadowBlur = 12;
  ctx.fillText(String(game.score).padStart(6, '0'), width / 2, 66);
  ctx.shadowBlur = 0;
  ctx.fillStyle = PALETTE.hudDim;
  ctx.font = `bold 13px ${FONT}`;
  ctx.fillText(`BEST ${String(game.best).padStart(6, '0')}`, width / 2, 88);

  // Combo meter under the score.
  if (game.combo > 1) {
    ctx.fillStyle = PALETTE.combo;
    ctx.font = `bold 20px ${FONT}`;
    ctx.fillText(`COMBO x${game.combo}`, width / 2, 116);
    ctx.fillStyle = 'rgba(255, 228, 94, 0.3)';
    ctx.fillRect(width / 2 - 60, 124, 120, 5);
    ctx.fillStyle = PALETTE.combo;
    ctx.fillRect(width / 2 - 60, 124, 120 * (game.comboTimer / 3), 5);
  }

  // Lives as hearts and credits, top right.
  ctx.textAlign = 'right';
  ctx.fillStyle = PALETTE.hudDim;
  ctx.font = `bold 15px ${FONT}`;
  ctx.fillText('LIVES', width - 28, 34);
  drawHearts(ctx, width - 28, 58, game.lives);
  ctx.fillStyle = PALETTE.hudDim;
  ctx.font = `bold 15px ${FONT}`;
  ctx.fillText(`CREDIT ${String(game.credits).padStart(2, '0')}`, width - 28, 88);

  // Active power-up timers, bottom left.
  ctx.textAlign = 'left';
  ctx.font = `bold 14px ${FONT}`;
  let line = 0;
  const timers = [];
  if (game.player.spreadTimer > 0) timers.push(['SPREAD', game.player.spreadTimer, PALETTE.powerSpread]);
  if (game.player.rapidTimer > 0) timers.push(['RAPID', game.player.rapidTimer, PALETTE.powerRapid]);
  if (game.player.shieldTimer > 0) timers.push(['SHIELD', game.player.shieldTimer, PALETTE.powerShield]);
  for (const [name, seconds, color] of timers) {
    ctx.fillStyle = color;
    ctx.fillText(`${name} ${Math.ceil(seconds)}s`, 28, ARENA.height - 24 - line * 20);
    line += 1;
  }

  // Boss health bar, pinned to the bottom centre so it never collides
  // with the score, the combo meter or the boss sprite itself.
  if (game.swarm.boss) {
    const boss = game.swarm.boss;
    const barWidth = 420;
    const x = width / 2 - barWidth / 2;
    const y = ARENA.height - 44;
    ctx.textAlign = 'center';
    ctx.fillStyle = BOSS.boss;
    ctx.font = `bold 16px ${FONT}`;
    ctx.fillText(`⚠ ${BOSS.name} ⚠`, width / 2, y - 6);
    ctx.fillStyle = 'rgba(255, 46, 99, 0.25)';
    ctx.fillRect(x, y, barWidth, 10);
    ctx.fillStyle = BOSS.boss;
    ctx.fillRect(x, y, barWidth * Math.max(0, boss.hp / boss.maxHp), 10);
    ctx.strokeStyle = 'rgba(255, 46, 99, 0.6)';
    ctx.lineWidth = 1;
    ctx.strokeRect(x + 0.5, y + 0.5, barWidth, 10);
  }

  // Wave banner, centre screen.
  if (game.bannerTimer > 0) {
    const alpha = Math.min(1, game.bannerTimer * 2);
    ctx.globalAlpha = alpha;
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.hudText;
    ctx.font = `bold 54px ${FONT}`;
    ctx.shadowColor = '#40e0ff';
    ctx.shadowBlur = 24;
    ctx.fillText(game.bannerText, width / 2, ARENA.height / 2 - 40);
    ctx.shadowBlur = 0;
    ctx.fillStyle = PALETTE.hudDim;
    ctx.font = `bold 18px ${FONT}`;
    ctx.fillText(game.bannerSub, width / 2, ARENA.height / 2 - 6);
    ctx.globalAlpha = 1;
  }
  ctx.restore();
}

function drawHearts(ctx, rightX, y, lives) {
  const max = PLAYER.maxLives;
  for (let i = 0; i < max; i++) {
    const x = rightX - (max - 1 - i) * 26;
    const filled = i < lives;
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = filled ? PALETTE.enemyDrifter : 'rgba(255, 77, 109, 0.18)';
    ctx.shadowColor = filled ? PALETTE.enemyDrifter : 'transparent';
    ctx.shadowBlur = filled ? 10 : 0;
    ctx.beginPath();
    ctx.moveTo(0, 6);
    ctx.bezierCurveTo(-9, -3, -6, -10, 0, -4);
    ctx.bezierCurveTo(6, -10, 9, -3, 0, 6);
    ctx.fill();
    ctx.restore();
  }
}

export function drawTitleScreen(ctx, game, time) {
  const { width, height } = ARENA;
  ctx.save();
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(5, 6, 15, 0.55)';
  ctx.fillRect(0, 0, width, height);
  const bob = Math.sin(time * 1.4) * 8;
  ctx.fillStyle = '#3dffc8';
  ctx.font = `bold 92px ${FONT}`;
  ctx.shadowColor = '#3dffc8';
  ctx.shadowBlur = 34;
  ctx.fillText('VOIDBREAKER', width / 2, 210 + bob);
  ctx.shadowBlur = 0;
  ctx.fillStyle = PALETTE.hudText;
  ctx.font = `bold 22px ${FONT}`;
  ctx.fillText('— NEON ARENA BLASTER —', width / 2, 252 + bob);
  ctx.fillStyle = PALETTE.hudDim;
  ctx.font = `bold 17px ${FONT}`;
  ctx.fillText('Blast the swarm. Chain kills for COMBO. Survive the VOIDMAW every 5th wave.', width / 2, 310);
  ctx.fillStyle = PALETTE.hudText;
  ctx.font = `bold 17px ${FONT}`;
  ctx.fillText('WASD / ARROWS — fly      MOUSE — aim      CLICK / SPACE — fire', width / 2, 352);
  ctx.fillText('P — pause      M — mute      R — restart', width / 2, 380);
  ctx.fillStyle = PALETTE.powerSpread;
  ctx.fillText('S spread shot   •   R rapid fire   •   H shield   •   + extra life', width / 2, 424);
  if (Math.floor(time * 1.6) % 2 === 0) {
    ctx.fillStyle = PALETTE.combo;
    ctx.font = `bold 24px ${FONT}`;
    ctx.fillText('▶  CLICK OR PRESS ENTER TO START  ◀', width / 2, 500);
  }
  ctx.fillStyle = PALETTE.hudDim;
  ctx.font = `bold 16px ${FONT}`;
  ctx.fillText(`BEST SCORE  ${String(game.best).padStart(6, '0')}      CREDIT ${String(game.credits).padStart(2, '0')}`, width / 2, 556);
  ctx.restore();
}

export function drawPauseOverlay(ctx) {
  const { width, height } = ARENA;
  ctx.save();
  ctx.fillStyle = 'rgba(5, 6, 15, 0.7)';
  ctx.fillRect(0, 0, width, height);
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.hudText;
  ctx.font = `bold 56px ${FONT}`;
  ctx.fillText('PAUSED', width / 2, height / 2 - 10);
  ctx.fillStyle = PALETTE.hudDim;
  ctx.font = `bold 18px ${FONT}`;
  ctx.fillText('Press P to resume — R to restart', width / 2, height / 2 + 34);
  ctx.restore();
}

export function drawGameOverScreen(ctx, game, time) {
  const { width, height } = ARENA;
  ctx.save();
  ctx.fillStyle = 'rgba(5, 6, 15, 0.72)';
  ctx.fillRect(0, 0, width, height);
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.danger;
  ctx.font = `bold 84px ${FONT}`;
  ctx.shadowColor = PALETTE.danger;
  ctx.shadowBlur = 30;
  ctx.fillText('GAME OVER', width / 2, 230);
  ctx.shadowBlur = 0;
  ctx.fillStyle = PALETTE.hudDim;
  ctx.font = `bold 18px ${FONT}`;
  ctx.fillText(`YOU REACHED WAVE ${game.wave}`, width / 2, 280);
  ctx.fillStyle = PALETTE.hudText;
  ctx.font = `bold 20px ${FONT}`;
  ctx.fillText('FINAL SCORE', width / 2, 340);
  ctx.fillStyle = PALETTE.combo;
  ctx.font = `bold 72px ${FONT}`;
  ctx.shadowColor = PALETTE.combo;
  ctx.shadowBlur = 22;
  ctx.fillText(String(game.score).padStart(6, '0'), width / 2, 420);
  ctx.shadowBlur = 0;
  const isBest = game.score >= game.best && game.score > 0;
  if (isBest) {
    ctx.fillStyle = PALETTE.player;
    ctx.font = `bold 24px ${FONT}`;
    ctx.fillText('★ NEW BEST SCORE ★', width / 2, 466);
  } else {
    ctx.fillStyle = PALETTE.hudDim;
    ctx.font = `bold 18px ${FONT}`;
    ctx.fillText(`BEST  ${String(game.best).padStart(6, '0')}`, width / 2, 466);
  }
  if (Math.floor(time * 1.6) % 2 === 0) {
    ctx.fillStyle = PALETTE.hudText;
    ctx.font = `bold 22px ${FONT}`;
    const creditLine = game.credits > 0
      ? `PRESS ENTER TO PLAY AGAIN  (CREDIT ${String(game.credits).padStart(2, '0')})`
      : 'PRESS ENTER FOR FREE PLAY  (CREDITS REFILL)';
    ctx.fillText(creditLine, width / 2, 540);
  }
  ctx.restore();
}
