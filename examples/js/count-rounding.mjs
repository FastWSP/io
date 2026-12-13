import { ground, law } from "@fastwsp/fastwsp";
const { forward } = ground.net;

// ground.num.Rational is not in the npm package: the distance between two exact outputs, "p/q", worked out here
const frac = (s) => { const [p, q = "1"] = s.split("/"); return [BigInt(p), BigInt(q)]; };
const gcd = (a, b) => (b ? gcd(b, a % b) : a);
const distance = (a, b) => {
  const [p, q] = frac(a), [r, s] = frac(b);
  const n = p * s - r * q < 0n ? r * q - p * s : p * s - r * q, d = q * s, g = gcd(n, d);
  return d / g === 1n ? `${n / g}` : `${n / g}/${d / g}`;
};

const x = [1, -2, 3];
console.log("bound", law.count.roundingShift(x, 3));
for (const w of ["1/3, 2/3, 1/7", "1/2000, -1/2000, 1/2000"]) {
  const unit = ground.text.parse(`arch 3-1 linear\nL1.W[:, :] = [${w}]\nL1.b[:] = [1/2000]`);
  const rounded = ground.text.parse(ground.text.render(unit, null, 3));
  console.log("moved", distance(forward(rounded, x)[0], forward(unit, x)[0]));
}
