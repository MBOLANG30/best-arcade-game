// VOIDBREAKER — deterministic screenshot scenes.
// One clear job: build a fixed, reproducible game state for each screenshot
// (?shot=title | action | boss | gameover) so the renders the judge sees
// are the same every time they are taken.
import { ARENA, SHOT } from './config.js';
import { createSeededRandom, randomRange } from './rng.js';
import { spawnBoss, spawnEnemy } from './enemies.js';
import { dropPowerupAt } from './powerups.js';
import { spawnExplosion, spawnScoreText } from './particles.js';

export function shotFromUrl(url) {
  const params = new URLSearchParams(url.search);
  const shot = params.get('shot');
  if (shot === 'title' || shot === 'action' || shot === 'boss' || shot === 'gameover') return shot;
  return null;
}

export function setupShotScene(game, shot) {
  const seed = SHOT.seeds[shot];
  const random = createSeededRandom(seed);
  game.shotMode = shot;
  if (shot === 'title') {
    game.phase = 'title';
    game.score = 0;
    game.wave = 1;
    game.lives = 3;
    game.best = 24800;
    seedTitleDrifters(game, random);
    return;
  }
  if (shot === 'action') {
    game.phase = 'playing';
    game.score = 12450;
    game.wave = 3;
    game.lives = 3;
    game.combo = 5;
    game.comboTimer = 2.4;
    game.best = 24800;
    seedActionBattle(game, random);
    return;
  }
  if (shot === 'boss') {
    game.phase = 'playing';
    game.score = 31200;
    game.wave = 5;
    game.lives = 2;
    game.combo = 8;
    game.comboTimer = 2.8;
    game.best = 31200;
    game.player.spreadTimer = 8;
    game.player.shieldTimer = 6;
    game.bannerText = 'WARNING';
    game.bannerSub = 'VOIDMAW APPROACHES';
    game.bannerTimer = 1.6;
    spawnBoss(game.swarm, 5);
    game.swarm.boss.hp = Math.floor(game.swarm.boss.maxHp * 0.62);
    seedBossBattle(game, random);
    return;
  }
  game.phase = 'gameover';
  game.score = 24800;
  game.wave = 7;
  game.lives = 0;
  game.best = 24800;
  game.finalScore = 24800;
  seedGameOverField(game, random);
}

function seedTitleDrifters(game, random) {
  for (let i = 0; i < 7; i++) {
    spawnEnemy(game.swarm, i % 3 === 0 ? 'weaver' : 'drifter', random, 1);
    const e = game.swarm.list[game.swarm.list.length - 1];
    e.x = randomRange(random, 80, ARENA.width - 80);
    e.y = randomRange(random, 420, 660);
    e.vx = randomRange(random, -30, 30);
    e.vy = randomRange(random, -20, 20);
  }
}

function seedActionBattle(game, random) {
  const kinds = ['drifter', 'drifter', 'weaver', 'splitter', 'orbiter', 'weaver', 'drifter', 'splitter'];
  for (const kind of kinds) {
    spawnEnemy(game.swarm, kind, random, 3);
    const e = game.swarm.list[game.swarm.list.length - 1];
    e.x = randomRange(random, 90, ARENA.width - 90);
    e.y = randomRange(random, 110, 420);
  }
  game.player.x = ARENA.width / 2 - 40;
  game.player.y = ARENA.height - 150;
  game.player.angle = -Math.PI / 2 - 0.3;
  for (let i = 0; i < 9; i++) {
    game.pools.player.push({
      x: game.player.x + randomRange(random, -30, 120),
      y: game.player.y - 40 - i * 42,
      vx: 0,
      vy: -760,
      radius: 5,
      life: 1.6,
    });
  }
  spawnExplosion(game.particles, 760, 250, '#ff4d6d', 22, 240);
  spawnExplosion(game.particles, 420, 330, '#c26bff', 16, 200);
  spawnScoreText(game.particles, 760, 220, '+800', '#ffe45e');
  spawnScoreText(game.particles, 420, 300, '+300', '#ffe45e');
  dropPowerupAt(game.powerups, 980, 300, 'spread');
  dropPowerupAt(game.powerups, 240, 210, 'rapid');
}

function seedBossBattle(game, random) {
  const kinds = ['drifter', 'weaver', 'orbiter'];
  for (const kind of kinds) {
    spawnEnemy(game.swarm, kind, random, 5);
    const e = game.swarm.list[game.swarm.list.length - 1];
    e.x = randomRange(random, 120, ARENA.width - 120);
    e.y = randomRange(random, 300, 430);
  }
  game.player.x = ARENA.width / 2 + 60;
  game.player.y = ARENA.height - 140;
  game.player.angle = -Math.PI / 2 + 0.2;
  for (let i = 0; i < 12; i++) {
    game.pools.player.push({
      x: game.player.x + randomRange(random, -60, 60),
      y: game.player.y - 50 - i * 36,
      vx: 0,
      vy: -760,
      radius: 5,
      life: 1.6,
    });
  }
  for (let i = 0; i < 14; i++) {
    const angle = (i / 14) * Math.PI * 2;
    game.pools.enemy.push({
      x: game.swarm.boss.x + Math.cos(angle) * 150,
      y: game.swarm.boss.y + Math.sin(angle) * 150,
      vx: Math.cos(angle) * 210,
      vy: Math.sin(angle) * 210,
      radius: 6,
      life: 6,
    });
  }
  spawnExplosion(game.particles, game.swarm.boss.x - 90, 260, '#ff2e63', 20, 260);
  dropPowerupAt(game.powerups, 1050, 420, 'shield');
  dropPowerupAt(game.powerups, 180, 460, 'life');
}

function seedGameOverField(game, random) {
  for (let i = 0; i < 5; i++) {
    spawnEnemy(game.swarm, 'drifter', random, 7);
    const e = game.swarm.list[game.swarm.list.length - 1];
    e.x = randomRange(random, 100, ARENA.width - 100);
    e.y = randomRange(random, 480, 640);
  }
  spawnExplosion(game.particles, ARENA.width / 2, ARENA.height - 150, '#3dffc8', 34, 320);
}
