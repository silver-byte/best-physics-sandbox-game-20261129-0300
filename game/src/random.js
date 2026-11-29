// A small seeded random number generator (mulberry32): the same seed always gives the same
// sequence, which is what makes the screenshot scenes reproducible. random() returns [0,1),
// randomRange(a,b) returns [a,b), and pick() returns an element of an array.
export function createRandom(seed) {
  let a = seed | 0;
  return function random() {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function randomRange(random, min, max) {
  return min + random() * (max - min);
}
