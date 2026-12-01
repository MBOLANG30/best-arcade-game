// VOIDBREAKER — tuning constants and palette.
// One clear job: every number the game balances on lives here, so a tweak
// never means hunting through gameplay code.
export const ARENA = { width: 1280, height: 720 };

export const PALETTE = {
  background: '#05060f',
  grid: 'rgba(64, 224, 255, 0.07)',
  player: '#3dffc8',
  playerCore: '#eafff8',
  bullet: '#ffe45e',
  enemyDrifter: '#ff4d6d',
  enemyWeaver: '#c26bff',
  enemySplitter: '#ff9f1c',
  enemyShard: '#ffb84d',
  enemyOrbiter: '#4dc9ff',
  boss: '#ff2e63',
  powerSpread: '#ff5ce1',
  powerRapid: '#ffe45e',
  powerShield: '#4dc9ff',
  powerLife: '#3dffc8',
  hudText: '#e8fbff',
  hudDim: '#7fa8c9',
  danger: '#ff4d6d',
  combo: '#ffe45e',
};

export const PLAYER = {
  radius: 16,
  accel: 2600,
  maxSpeed: 430,
  drag: 0.86,
  fireCooldown: 0.16,
  rapidFireCooldown: 0.08,
  invulnerableSeconds: 2.0,
  maxLives: 5,
  startLives: 3,
  startCredits: 3,
};

export const BULLET = {
  playerSpeed: 760,
  playerRadius: 5,
  enemySpeed: 260,
  enemyRadius: 6,
  maxPlayerBullets: 120,
};

export const ENEMY = {
  drifter: { radius: 18, hp: 1, speed: 130, score: 100, color: PALETTE.enemyDrifter },
  weaver: { radius: 17, hp: 2, speed: 105, score: 150, color: PALETTE.enemyWeaver },
  splitter: { radius: 24, hp: 3, speed: 80, score: 200, color: PALETTE.enemySplitter },
  shard: { radius: 11, hp: 1, speed: 210, score: 50, color: PALETTE.enemyShard },
  orbiter: { radius: 16, hp: 2, speed: 150, score: 175, color: PALETTE.enemyOrbiter },
};

export const BOSS = {
  radius: 64,
  hp: 90,
  score: 5000,
  name: 'VOIDMAW',
  turretCount: 3,
  spiralInterval: 0.9,
  burstInterval: 2.4,
};

export const WAVES = {
  baseCount: 5,
  perWave: 2,
  spawnInterval: 0.5,
  clearBonus: 250,
  bossEvery: 5,
};

export const COMBO = {
  windowSeconds: 3.0,
  maxMultiplier: 8,
};

export const POWERUP = {
  dropChance: 0.18,
  lifeChance: 0.12,
  fallSpeed: 90,
  radius: 15,
  spreadSeconds: 12,
  rapidSeconds: 10,
  shieldSeconds: 15,
};

export const SHOT = {
  seeds: { title: 11, action: 42, boss: 77, gameover: 99 },
};
