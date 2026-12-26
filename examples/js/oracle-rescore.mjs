import { ground, measure } from "@fastwsp/fastwsp";
const { forward } = ground.net;

const net = ground.text.parse("arch 2-2 linear\nL1.W[:, :] = [0.3, 0, 0.1, 0.2]");
const points = [[[1, 1], 0], [[2, 0], 0], [[0, 2], 1], [[3, 3], 0]];
console.log("at [1, 1], float:", ...forward(net, [1, 1], "float"));
console.log("at [1, 1], exact:", ...forward(net, [1, 1]));
// the score in float mode: the larger output decides, the lower one on a tie;
// a share as an exact fraction
const decideFloat = (x) => {
  const y = forward(net, x, "float");
  return y.indexOf(Math.max(...y));
};
const gcd = (a, b) => (b ? gcd(b, a % b) : a);
const share = (a, n) => (gcd(a, n) === n ? `${a / n}` : `${a / gcd(a, n)}/${n / gcd(a, n)}`);
const right = points.filter(([x, y]) => decideFloat(x) === y).length;
console.log("float score:", share(right, points.length));
console.log("exact re-score:", measure.oracle.rescoreExact(net, points));
