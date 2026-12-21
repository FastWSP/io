// The bounds' run, shared by the notebook's Worker (src/notebook/live-worker.js) and a test that runs it in Node: no
// DOM here. The network the library compiles for its table D6 (two inputs, each from 0 to 15), and a box grown from
// the point (8, 4) a half at a time. At each size, the bounds of its output "yes" over the box three ways: interval
// propagation, linear relaxation, and branch and bound's exact maximum and minimum, each with a certificate that
// verify checks and the point that attains it, which the network is run at.

export const RULE = "D6", SEED = 7, N = 15, CENTRE = [8, 4], TOP = 8, STEP = 0.5;

// a number written exactly: a half as a fraction, since the library refuses a number that is not whole
const exact = (v) => (Number.isInteger(v) ? String(v) : `${v * 2}/2`);

// the square of radius `r` about the centre, cut where it would leave the inputs' square from 0 to N; and, for each
// input, whether its low end and its high end were cut there
export function boxAt(r, centre = CENTRE) {
  return {
    box: centre.map((c) => [exact(Math.max(0, c - r)), exact(Math.min(N, c + r))]),
    cut: centre.map((c) => [c - r < 0, c + r > N]),
  };
}

// minus a fraction written p/q
const neg = (q) => (q === "0" ? "0" : q.startsWith("-") ? q.slice(1) : `-${q}`);

// emits { type: "map", decisions, classes, centre, top, text } and then a { type: "step", step } for each size
export function run(fw, emit, core = (f) => f(), tick = () => {}) {
  const { make, know, ground } = fw;
  const t = core(() => make.data.fromRule(RULE, SEED)), net = t.reference, yes = t.classes.indexOf("yes");
  const decisions = [];
  for (let b = 0; b <= N; b++) for (let a = 0; a <= N; a++) decisions.push(core(() => ground.net.decide(net, [a, b])));
  emit({ type: "map", decisions, classes: t.classes, centre: CENTRE, top: TOP, text: ground.text.render(net) });
  // the least of yes is minus the most of minus yes
  const up = [t.classes.map((_, i) => (i === yes ? 1 : 0)), 0];
  const down = [up[0].map((v) => -v), 0];
  for (let k = 0; k * STEP <= TOP; k++) {
    const r = k * STEP, { box, cut } = boxAt(r);
    const t0 = performance.now();
    const iv = core(() => know.bound.interval(net, box))[yes], lin = core(() => know.bound.linear(net, box))[yes];
    const hi = core(() => know.bound.complete(net, box, up)), lo = core(() => know.bound.complete(net, box, down));
    const verified = core(() => know.bound.verify(net, box, up, hi).length === 0 && know.bound.verify(net, box, down, lo).length === 0);
    // the network run at each certificate's point: it must give the bound itself
    const atHi = core(() => ground.net.forward(net, hi.x))[yes], atLo = core(() => ground.net.forward(net, lo.x))[yes];
    const us = (performance.now() - t0) * 1000;
    tick();
    emit({ type: "step", step: { r, box, cut, interval: iv, linear: lin, exact: [neg(`${lo.bound}`), `${hi.bound}`], hiX: hi.x, loX: lo.x, atHi, atLo, leaves: hi.leaves + lo.leaves, verified, us } });
  }
  return { net, yes };
}
