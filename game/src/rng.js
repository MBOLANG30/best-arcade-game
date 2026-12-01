// VOIDBREAKER — small deterministic random number helpers.
// One clear job: seeded randomness so screenshot scenes and wave layouts
// can be reproduced exactly, while live play uses an unseeded stream.
export function createSeededRandom(seed) {
  let state = seed >>> 0;
  return function nextRandom() {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function randomRange(random, min, max) {
  return min + random() * (max - min);
}

export function randomInt(random, min, max) {
  return Math.floor(randomRange(random, min, max + 1));
}

export function pickFrom(random, list) {
  return list[Math.floor(random() * list.length)];
}

export function shuffleInPlace(random, list) {
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list;
}

export function clamp(value, min, max) {
  return value < min ? min : value > max ? max : value;
}

export function distanceSquared(ax, ay, bx, by) {
  const dx = ax - bx;
  const dy = ay - by;
  return dx * dx + dy * dy;
}
