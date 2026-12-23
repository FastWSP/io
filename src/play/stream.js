// A draw from one of fastwsp's named streams (SEED-STREAMS), counted in plain whole numbers by the rule the library
// states for it: SplitMix read at a counter, its mix Stafford's thirteenth, and a stream's key the seed with the
// FNV-1a hash of the stream's name. A play draws from the library; its second count draws here, and the two must agree.
const M64 = (1n << 64n) - 1n;
const mix = (z) => { z = ((z ^ (z >> 30n)) * 0xbf58476d1ce4e5b9n) & M64; z = ((z ^ (z >> 27n)) * 0x94d049bb133111ebn) & M64; return z ^ (z >> 31n); };
const fnv1a = (name) => { let h = 0xcbf29ce484222325n; for (const b of new TextEncoder().encode(name)) h = ((h ^ BigInt(b)) * 0x100000001b3n) & M64; return h; };
// draw k of the stream `name` under `seed`: a whole number under 2^64
export const plainDraw = (seed, name, k) => mix((mix(BigInt(seed) ^ fnv1a(name)) + BigInt(k + 1) * 0x9e3779b97f4a7c15n) & M64);
