// The repair run (live-worker.js runs it, live.js draws it): a delivery van's rule, table D5, compiled to a network;
// a fault planted in the network; and nine ways to mend it, each judged by the library's host on the 130 points it
// holds out. Three ways read the rules the network should keep (the specification); six are the host's arms, which
// never read them. The page counts everything again itself: the rules at all 512 situations, every network's
// decisions by its own exact forward pass, each held-out score, and each recovery.
//
// It touches no DOM and calls fastwsp only through `fw`, so Node runs it as the Worker does (tests/site.test.mjs).

// D5: fuel, load and distance, each 0 to 7; wait, refuel or deliver. The rules as fastwsp's rule lists write them,
// x0 the fuel, x1 the load and x2 the distance
export const SPEC = "if x0 < 2: 1\nelif x1 >= 1 and x0 - x2 >= 1: 2\nelif x1 >= 1: 1\nelse: 0";
export const RULES = ["fuel < 2: refuel", "load ≥ 1 and fuel − distance ≥ 1: deliver", "load ≥ 1: refuel", "else wait"];
export const INPUTS = ["fuel", "load", "distance"];
export const N = 8;
// the 512 situations in the table's own order, the distance fastest
export const POINTS = Array.from({ length: N ** 3 }, (_, k) => [Math.floor(k / (N * N)), Math.floor(k / N) % N, k % N]);
export const indexOf = ([fuel, load, dist]) => (+fuel * N + +load) * N + +dist;
// the rules, decided by this page: 0 wait, 1 refuel, 2 deliver
export const answer = ([fuel, load, dist]) => (fuel < 2 ? 1 : load >= 1 && fuel - dist >= 1 ? 2 : load >= 1 ? 1 : 0);
// which of RULES answers: 0 to 3, the last the default
export const ruleOf = ([fuel, load, dist]) => (fuel < 2 ? 0 : load >= 1 && fuel - dist >= 1 ? 1 : load >= 1 ? 2 : 3);

// the split's seed and the random search's budget
export const SEED = 20261204, BUDGET = 25, LABELS = 128;

// the faults (FAULT-VARAM, the four the library plants, and two of them in a row), each planted where the library's
// own examples plant it
export const FAULTS = [
  { id: "hot", name: "a hot unit", plant: [["hot_unit", { unit: 3 }]] },
  { id: "bias", name: "a wrong output bias", plant: [["output_bias", { row: 0 }]] },
  { id: "swap", name: "two outputs swapped", plant: [["swapped_outputs", { rows: [1, 2] }]] },
  { id: "mirror", name: "two inputs swapped", plant: [["mirrored_inputs", { columns: [0, 2] }]] },
  { id: "cycle", name: "three outputs in a cycle", plant: [["swapped_outputs", { rows: [0, 1] }], ["swapped_outputs", { rows: [1, 2] }]] },
];

// the ways to mend it: `rules` read the specification, `host` are the host's arms
export const WAYS = [
  { id: "visible", code: "REPAIR-VISIBLE", short: "by structure", reads: "rules", does: "Repair by structure: every first unit whose whole weights share a factor is divided by it, and every output bias set by the margin law; kept only if the network then agrees with the rules everywhere" },
  { id: "invisible", code: "REPAIR-INVISIBLE", short: "by a swap", reads: "rules", does: "Repair by a swap: each exchange of two output rows, then of two input columns, tried in turn; the first that agrees with the rules everywhere is kept" },
  { id: "reading", code: "REPAIR-BY-READING", short: "by reading", reads: "rules", does: "Repair by reading: the network read back as rules, and its outputs, then its inputs, renamed until the reading is the specification" },
  { id: "none", code: "ARM-NO-EDIT", short: "no edit", reads: "host", does: "No edit: the network left as it is, recovery 0 by definition" },
  { id: "placebo", code: "ARM-PLACEBO", short: "a placebo", reads: "host", does: "A placebo: two weights changed at random and left in place, whatever they score" },
  { id: "majority", code: "ARM-MAJORITY", short: "majority", reads: "host", does: "The majority floor: every weight 0 but the output bias of the commonest answer in the host's aim part, so it gives that answer everywhere" },
  { id: "search", code: "ARM-RANDOM-SEARCH", short: "random search", reads: "host", does: `Random search: ${BUDGET} calls to the host, each scoring a random change of two weights on the aim part; the best kept` },
  { id: "trained", code: "ARM-TRAINED", short: "trained", reads: "host", does: `Trained: the same shape fitted by 300 steps of gradient descent to ${LABELS} labelled points of the aim part, from random weights` },
  { id: "reference", code: "ARM-REFERENCE", short: "the reference", reads: "host", does: "The reference: the healthy network itself, the ceiling every repair is measured against" },
];

// exact fractions in BigInt, written as fastwsp writes them
const Q = (t) => { const [p, q = "1"] = String(t).split("/"); return [BigInt(p), BigInt(q)]; };
const lowest = ([p, q]) => { if (q < 0n) [p, q] = [-p, -q]; let a = p < 0n ? -p : p, b = q; while (b) [a, b] = [b, a % b]; const g = a || 1n; return [p / g, q / g]; };
const write = ([p, q]) => (q === 1n ? `${p}` : `${p}/${q}`);
export const frac = (n, d) => write(lowest([BigInt(n), BigInt(d)]));
// recovery R = (reported − start) / (ceiling − start), NB §12.2; none when the start is at the ceiling
export function recovery(start, reported, ceiling) {
  const [a, b] = Q(start), [c, d] = Q(reported), [e, f] = Q(ceiling);
  const num = lowest([c * b - a * d, d * b]), den = lowest([e * b - a * f, f * b]);
  if (den[0] === 0n) return null;
  return write(lowest([num[0] * den[1], num[1] * den[0]]));
}

// a network of relu and linear layers run at whole inputs, exactly, and its decision: the largest output, the first of
// equals, as fastwsp decides
const cmp = ([a, b], [c, d]) => (a * d > c * b ? 1 : a * d < c * b ? -1 : 0);
export function decideExactly(layers, x) {
  let h = x.map((v) => [BigInt(v), 1n]);
  for (const [W, bias, act] of layers) {
    if (act !== "relu" && act !== "linear") throw new Error(`the page runs relu and linear layers only, not ${act}`);
    h = W.map((row, i) => {
      let z = Q(bias[i]);
      row.forEach((w, j) => { const [a, c] = Q(w), [u, v] = h[j]; if (a && u) z = lowest([z[0] * c * v + a * u * z[1], z[1] * c * v]); });
      return act === "relu" && z[0] < 0n ? [0n, 1n] : z;
    });
  }
  let best = 0;
  for (let i = 1; i < h.length; i++) if (cmp(h[i], h[best]) > 0) best = i;
  return best;
}

// The run: every fault, and every way to mend it. `emit` hears { type: "setup" } once and { type: "step" } for each
// fault and each way; `core` runs each call into fastwsp (the Worker times them), `tick` after each step.
export function run(fw, emit, core = (f) => f(), tick = () => {}) {
  const { make, ground, measure, search } = fw;
  const { Host, Budget } = measure.oracle;
  const t = core(() => make.data.fromRule("D5"));
  const parts = core(() => make.data.split(t, SEED));
  const table = new Array(POINTS.length);
  for (const [x, y] of t.points) table[indexOf(x)] = y;
  const decisions = (net) => core(() => POINTS.map((x) => ground.net.decide(net, x)));
  const right = (d) => d.filter((v, k) => v === table[k]).length;
  const lines = (edit) => String(edit).split("\n").filter(Boolean);
  emit({ type: "setup", classes: [...t.classes], table, report: parts.report.map(([x]) => indexOf(x)), aim: parts.aim.length, layers: t.reference.layers(), text: String(t.reference) });
  for (const f of FAULTS) {
    const t0 = performance.now();
    const faulty = core(() => f.plant.reduce((n, [kind, place]) => make.fault.plant(n, kind, place), t.reference));
    const d0 = decisions(faulty);
    emit({ type: "step", step: { fault: f.id, way: "fault", layers: faulty.layers(), text: String(faulty), decisions: d0, right: right(d0), invisible: core(() => make.fault.isInvisible(t.reference, faulty)), edit: lines(core(() => ground.edit.diff(t.reference, faulty))), us: (performance.now() - t0) * 1000 } });
    tick();
    for (const w of WAYS) {
      const t1 = performance.now();
      const host = core(() => new Host(t, parts, new Budget(w.id === "search" ? BUDGET : 0)));
      let r, move = null;
      if (w.reads === "rules") {
        const [net, m] = core(() => search.repair[w.id === "reading" ? "fromReading" : w.id](faulty, SPEC, t.domain));
        move = net === null ? null : m[0] === "program" ? lines(m[1]) : [`${m[0]} [${m[1].join(", ")}]`];
        // the repair handed to the host as the reference arm hands in a network: scored on the report part
        r = core(() => (net === null ? search.arm.noEdit(host, faulty) : search.arm.reference(host, faulty, net)));
      } else {
        r = core(() => ({
          none: () => search.arm.noEdit(host, faulty),
          placebo: () => search.arm.placebo(host, faulty, 2, 0),
          majority: () => search.arm.majority(host, faulty),
          search: () => search.arm.randomSearch(host, faulty, 2, 0),
          trained: () => search.arm.trained(host, faulty, LABELS, 300, "1/10", 0),
          reference: () => search.arm.reference(host, faulty, t.reference),
        })[w.id]());
      }
      const final = r.final, d = decisions(final), g = core(() => measure.stat.gains(r));
      const step = {
        fault: f.id, way: w.id, repaired: w.reads === "host" || move !== null, move,
        layers: final.layers(), text: String(final), decisions: d, right: right(d),
        start: String(r.heldOut[0]), reported: String(r.reported), ceiling: String(r.ceiling), calls: Number(r.calls),
        recovery: g.recovery === null || g.recovery === undefined ? null : String(g.recovery),
        edit: lines(core(() => ground.edit.diff(faulty, final))), us: (performance.now() - t1) * 1000,
      };
      r.free?.(); host.free?.();
      emit({ type: "step", step });
      tick();
    }
    faulty.free?.();
  }
  parts.free?.(); t.free?.();
}
