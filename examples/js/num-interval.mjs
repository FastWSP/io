import { ground } from "@fastwsp/fastwsp";
const { forward } = ground.net;
const { Interval, Rational } = ground.num;

const tenth = Interval.of(new Rational(1, 10));
console.log("1/10 in", String(tenth), tenth.contains(new Rational(1, 10)));

const net = ground.text.parse("arch 2-1 linear\nL1.W[:, :] = [1/10, 1/5]");
console.log("exact", ...forward(net, [1, 1]));
// in interval mode an output is its two ends, {lo, hi}; an Interval of them says what it holds
const ends = (out) => out.map(({ lo, hi }) => new Interval(lo, hi));
const [y] = ends(forward(net, [1, 1], "interval"));
console.log("interval", String(y), y.contains(new Rational(3, 10)));
const narrow = ends(forward(net, [1, 1], "interval", new Rational(1, 100)));
console.log("radius 1/100", ...narrow.map(String));
