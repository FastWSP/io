import { ground } from "@fastwsp/fastwsp";
const { forward, scaled } = ground.net;
const { parse, render } = ground.text;
const { Rational } = ground.num;

const net = parse(`arch 2-2-1 relu linear
L1.W[:, :] = [1/2, 1/3, -1/4, 1]
L1.b[:] = [0, 1/6]
L2.W[:, :] = [2/3, 1/5]`);
const domain = [[0, "1/2", 1, "3/2", 2], [0, 1, 2, 3]];

const s = scaled(net, domain);
console.log("C", s.scale, "| D", s.inputScale, "| bound", s.bound, "|", s.exact ? "exact in f64" : "not exact in f64");
console.log(render(s.network));

// the whole network at D x gives C times the outputs, and f64 gives the outputs exactly
for (const x of [["1/2", 3], [2, 1], ["3/2", 0]]) {
  const y = forward(net, x);
  const at = x.map((v) => String(Rational.parse(String(v)).mul(s.inputScale)));
  console.log(...x, "->", ...y, "| whole at", ...at, "->", ...forward(s.network, at),
    "=", s.scale, "*", ...y, "| f64 ->", ...s.forward(x));
}

// past the bound, the float path is refused
const far = scaled(net, [[0, "10000000000000000"], [0, 1]]);
console.log("bound", far.bound, "|", far.exact ? "exact in f64" : "not exact in f64");
try {
  far.forward(["10000000000000000", 1]);
} catch (e) {
  console.log(e.name, e.message);
}
try {
  scaled(parse("arch 1-1-1 tanh linear\nL1.W[:, :] = [1]\nL2.W[:, :] = [1]"), [[0, 1]]);
} catch (e) {
  console.log(e.name, e.message);
}
