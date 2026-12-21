// The notebook's live runs, one a Worker: fastwsp's speed and memory measured as they happen, after the library's own
// examples/live, on the npm package the site pins. The page starts a fresh Worker for each run, and for each size of
// the tables run, and closes it after: a WebAssembly memory grows and never shrinks, so closing the Worker is what
// gives it back, and the memory after a run is what that run cost. Each call into fastwsp is synchronous and timed;
// only the private file system (OPFS) is awaited.
//
// To the page:
//   { type: "ready", version, loadMs, memory }       the package loaded, its module instantiated
//   { type: "sample", t, memory, items, opfs, spent } while it runs, at most every 25 ms, and after each step
//   { type: "row", row }                             one result of the run
//   { type: "rows", rows } then { type: "step", step }  the linear-program run: its polygon, then each answer
//   { type: "setup", … } then { type: "bins", … }       the permutation test's run: its data, then its histogram so far
//   { type: "row", row: { words, at, tokens, scores, cuts, … } }  TextTiling's run: the text's tokens and every gap and cut
//   { type: "map", … } then { type: "step", step }       the bounds' run: the network's decisions, then each box's bounds
//   { type: "step", step }                                the grow-and-shrink run and the symmetry run: each network
//   { type: "row", row: { layout, layers, decisions, … } }  the rules run: the list compiled one way, decided everywhere
//   { type: "setup", … } then { type: "step", step }     the repair run: the table and the host's parts, then each
//                                                         fault and each way to mend it (src/notebook/repair.js)
//   { type: "done", t, memory, peak, items, opfs, spent }
//   { type: "error", message }
import * as fw from "@fastwsp/fastwsp";
import init from "fastwsp-glue";
import { tokenise, SAMPLE, STARTS, W, K, F, WIDTH, ROUNDS, APART, CUTOFFS } from "./tiling.js";
import { ACTIONS, POINTS, TOP } from "./rules.js";
import { run as repairs } from "./repair.js";

const started = performance.now();
const wasm = await init();   // the instance the package made: its memory is the module's own
const memory = () => wasm.memory.buffer.byteLength;
postMessage({ type: "ready", version: fw.version, loadMs: performance.now() - started, memory: memory() });

let clock = 0, last = -Infinity, peak = 0, items = 0, opfs = 0;
const spent = { core: 0, opfs: 0 };
const now = () => performance.now() - clock;
const core = (fn) => { const t = performance.now(); try { return fn(); } finally { spent.core += performance.now() - t; } };
const disk = async (fn) => { const t = performance.now(); try { return await fn(); } finally { spent.opfs += performance.now() - t; } };
function sample(force = false) {
  peak = Math.max(peak, memory());
  const t = now();
  if (!force && t - last < 25) return;
  last = t;
  postMessage({ type: "sample", t, memory: memory(), items, opfs, spent: { ...spent } });
}
async function open(name) {
  return disk(async () => {
    const dir = await (await navigator.storage.getDirectory()).getDirectoryHandle("fastwsp-notebook", { create: true });
    return (await dir.getFileHandle(name, { create: true })).createSyncAccessHandle();
  });
}

const RUNS = {
  // The timing run's workload (the library's design, §9.5): five networks of widths 16-64-64-16, each with its own kind
  // of weight, over 1,000 points, exact, in floats and scaled to whole weights. Each time is the best of three passes,
  // in microseconds a point; the scaled network's sum over every output must equal the exact network's.
  forward({ passes = 3 }) {
    const { Network, forward, scaled } = fw.ground.net, { Rational } = fw.ground.num;
    const WIDTHS = [16, 64, 64, 16], POINTS = 1000;
    const KINDS = [
      ["binary", [-1, 1], [1]],
      ["ternary", [-1, 0, 1], [1]],
      ["sparse whole", [...Array(12).fill(0), -3, -2, -1, 1, 2, 3], [1]],
      ["dyadic", null, null],
      ["fractions", [-5, -4, -3, -2, -1, 1, 2, 3, 4, 5], [7, 9, 10]],
    ];
    const xs = Array.from({ length: POINTS }, (_, p) => Array.from({ length: WIDTHS[0] }, (_, i) => (7 * p + 3 * i + p * i) % 6));
    const best = (pass) => {
      let b = Infinity;
      for (let k = 0; k < passes; k++) {
        const t = performance.now();
        core(pass);
        b = Math.min(b, ((performance.now() - t) * 1e3) / POINTS);
        items += POINTS;
        sample();
      }
      return b;
    };
    // every exact output summed; each partial sum lives in the module's memory, so each is freed once the next exists
    const total = (outputs) => {
      let sum = new Rational(0);
      for (const x of xs) for (const v of outputs(x)) { const next = sum.add(v); sum.free(); sum = next; }
      return sum;
    };
    for (const [kind, nums, dens] of KINDS) {
      const net = core(() => Network.random(WIDTHS, 1, nums, dens));
      const sum = core(() => total((x) => forward(net, x)));
      const exact = best(() => { for (const x of xs) forward(net, x, "exact"); });
      const float = best(() => { for (const x of xs) forward(net, x, "float"); });
      const whole = core(() => scaled(net, Array.from({ length: WIDTHS[0] }, () => [0, 1, 2, 3, 4, 5])));
      const same = core(() => total((x) => whole.forward(x)));
      const fast = best(() => { for (const x of xs) whole.forward(x); });
      postMessage({ type: "row", row: { kind, exact, float, scaled: fast, agrees: same.equals(sum) } });
      for (const value of [sum, same, whole, net]) value.free();
      sample(true);
    }
  },

  // A fold over a stream: the 512 points of the library's table D5, added again and again. They are written to OPFS
  // once as two blocks, the inputs and the classes, and each batch reads them back from OPFS and adds them; every 100
  // batches the fold's own bytes go to OPFS, and at the end they are read back and must be the same fold.
  async stream({ batches = 2000, every = 100 }) {
    const { ObservedFold } = fw.make.data, { Block } = fw.ground.block;
    const table = core(() => fw.make.data.fromRule("D5", 20261204));
    const points = table.points;
    const fold = new ObservedFold(table.domain, table.classes, "all");
    const handle = await open("fold.bytes");
    let writes = 0;
    const files = [];
    const made = core(() => [Block.fromRationals([points.length, table.domain.length], points.flatMap(([x]) => x)), Block.fromI32([points.length], points.map(([, y]) => y))]);
    for (const [k, block] of made.entries()) {
      const bytes = core(() => block.bytes());
      const file = await open(`points-${k}.block`);
      await disk(() => { file.truncate(0); file.write(bytes, { at: 0 }); file.flush(); });
      opfs += bytes.length;
      files.push({ file, buffer: new Uint8Array(bytes.length) });
      block.free();
    }
    // the module's memory while the points go through, from the first batch on: the fold's own cost
    let lo = Infinity, hi = 0;
    for (let b = 1; b <= batches; b++) {
      for (const { file, buffer } of files) await disk(() => file.read(buffer, { at: 0 }));
      const [xs, ys] = files.map(({ buffer }) => core(() => Block.read(buffer)));
      core(() => fold.addBlock(xs, ys, "aim"));
      xs.free(); ys.free();
      items += points.length;
      if (b % every === 0 || b === batches) {
        const bytes = core(() => fold.bytes());
        await disk(() => { handle.truncate(0); handle.write(bytes, { at: 0 }); handle.flush(); });
        opfs += bytes.length;
        writes += 1;
      }
      lo = Math.min(lo, memory()); hi = Math.max(hi, memory());
      sample();
    }
    const back = await disk(() => { const buf = new Uint8Array(handle.getSize()); handle.read(buf, { at: 0 }); handle.close(); return buf; });
    for (const { file } of files) file.close();
    const read = core(() => ObservedFold.read(back));
    const lookup = core(() => fold.result());
    postMessage({ type: "row", row: { seen: Number(fold.seen), kept: Number(fold.kept), writes, size: back.length, rules: lookup.rules.length, digest: fold.digest(), readBack: read.digest() === fold.digest(), during: [lo, hi], after: memory() } });
    for (const value of [lookup, read, fold, table]) value.free();
  },

  // One observed table of n distinct inputs, one point an input over a 64 x 64 domain, in a Worker of its own: the
  // module's memory after it is what that table costs.
  table({ n = 1000 }) {
    const side = 64, values = Array.from({ length: side }, (_, i) => i), domain = [values, values];
    const points = Array.from({ length: Math.min(n, side * side) }, (_, i) => [[i % side, Math.floor(i / side)], i % 3]);
    const before = memory(), t = performance.now();
    const observed = core(() => fw.make.data.fromPoints(domain, ["a", "b", "c"], points));
    const ms = performance.now() - t;
    observed.free();
    items += points.length;
    sample(true);
    postMessage({ type: "row", row: { n: points.length, ms, memory: memory(), grew: memory() - before } });
  },

  // Int8 vectors (VEC-INT8): pairs of vectors of whole thousandths over 2^10, so each value and the true dot product are
  // exact; each pair's similarity and bound come from fastwsp as exact text, and the true dot product lies within the
  // bound, checked in whole numbers, never in floats. A row a dimension: how far from the bound the error came.
  int8({ dims = [16, 64, 256, 1024, 4096], pairs = 200, seed = 2026 }) {
    let s = seed >>> 0 || 1;
    const draw = () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return (s % 2001) - 1000; };
    const ratio = (t) => { const [n, d = "1"] = String(t).split("/"); return [BigInt(n), BigInt(d)]; };
    const SH = 20n;   // each value is a whole number over 2^10, so a product is over 2^20
    for (const dim of dims) {
      const a = Array.from({ length: pairs * dim }, draw), b = Array.from({ length: pairs * dim }, draw);
      const X = core(() => fw.ground.vec.Int8Vectors.fromF64(dim, Float64Array.from(a, (v) => v / 1024)));
      const Y = core(() => fw.ground.vec.Int8Vectors.fromF64(dim, Float64Array.from(b, (v) => v / 1024)));
      let within = 0, worst = 0, sum = 0, simMs = 0;
      for (let i = 0; i < pairs; i++) {
        let dot = 0n;
        for (let k = i * dim; k < (i + 1) * dim; k++) dot += BigInt(a[k] * b[k]);
        const t = performance.now();
        const sim = core(() => X.similarity(i, Y, i)), bound = core(() => X.bound(i, Y, i));
        simMs += performance.now() - t;
        const [sn, sd] = ratio(sim), [bn, bd] = ratio(bound);
        // |dot/2^20 − sn/sd| ≤ bn/bd, in whole numbers: |dot·sd − sn·2^20|·bd ≤ bn·sd·2^20
        let gap = dot * sd - (sn << SH); if (gap < 0n) gap = -gap;
        const lhs = gap * bd, rhs = bn * sd << SH;
        if (lhs <= rhs) within++;
        const share = rhs ? Number((lhs * 1000000n) / rhs) / 1e6 : 0;
        worst = Math.max(worst, share); sum += share;
        items++;
        sample();
      }
      X.free(); Y.free();
      postMessage({ type: "row", row: { dim, pairs, within, worst, mean: sum / pairs, us: (simMs * 1000) / pairs } });
    }
  },

  // The linear-program run: a polygon of `sides` rows a_r · x ≤ β_r, whole numbers drawn from the seed, and the
  // objective g turned once round it in `turns` steps. Each step is one LP-SIMPLEX answer and its certificate,
  // checked twice: by the library's own `verify`, and here, in whole numbers, against the rows alone.
  lp({ sides = 12, turns = 360, seed = 2026 }) {
    const { maximize, verify } = fw.ground.lp;
    let s = seed >>> 0;
    const draw = () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s; };
    const rows = [];
    for (let r = 0; r < sides; r++) {
      const t = (2 * Math.PI * (r + (draw() % 40) / 100)) / sides;
      rows.push([[Math.round(10 * Math.cos(t)), Math.round(10 * Math.sin(t))], 60 + (draw() % 30)]);
    }
    postMessage({ type: "rows", rows });
    // exact fractions as [numerator, denominator], the denominator positive
    const q = (t) => { const [n, d = "1"] = String(t).split("/"); return [BigInt(n), BigInt(d)]; };
    const add = ([a, b], [c, d]) => [a * d + c * b, b * d], mul = ([a, b], [c, d]) => [a * c, b * d];
    const eq = ([a, b], [c, d]) => a * d === c * b, le = ([a, b], [c, d]) => a * d <= c * b;
    const Z = [0n, 1n], W = (v) => [BigInt(v), 1n];
    const dot = (a, x) => a.reduce((acc, ai, i) => add(acc, mul(W(ai), x[i])), Z);
    for (let k = 0; k < turns; k++) {
      const phi = (2 * Math.PI * k) / turns, g = [Math.round(100 * Math.cos(phi)), Math.round(100 * Math.sin(phi))];
      const t = performance.now();
      const answer = core(() => maximize(rows, g)), reasons = core(() => verify(rows, g, answer));
      const us = (performance.now() - t) * 1e3;
      const [tag, value, x, u] = answer;
      let own = tag === "optimal";
      if (own) {
        const X = x.map(q), U = u.map(q), V = q(value);
        own = rows.every(([a, b]) => le(dot(a, X), W(b)))                                  // x meets every row
          && U.every((ur) => le(Z, ur))                                                     // u ≥ 0
          && g.every((gi, i) => eq(U.reduce((acc, ur, r) => add(acc, mul(ur, W(rows[r][0][i]))), Z), W(gi)))   // Σ u_r a_r = g
          && eq(dot(g, X), V)                                                               // g · x is the value
          && eq(U.reduce((acc, ur, r) => add(acc, mul(ur, W(rows[r][1]))), Z), V);           // and so is Σ u_r β_r
      }
      items++;
      postMessage({ type: "step", step: { k, g, tag, value, x, u, verified: reasons.length === 0, own, us } });
      sample();
    }
  },

  // The permutation test's run: twelve plants in two beds of six, in each bed three had the new feed (made-up numbers).
  // Every way to relabel the plants within their beds is dealt, 6!·6! − 1 of them besides the data's own, and the
  // statistic of each (the new feed's total) counted into a histogram as it comes; then the library's p, which this
  // page counts again, and the same test drawn from seeds, 999 arrangements a seed.
  perm({ seeds = [1, 2, 3, 4, 5, 6] }) {
    const { Permutations } = fw.measure.stat;
    const BEDS = [6, 6], GROWTH = [31, 27, 35, 24, 29, 22, 26, 30, 21, 25, 19, 23], NEW = [0, 1, 2, 6, 7, 8];
    const T = (o) => NEW.reduce((a, i) => a + GROWTH[o[i]], 0);
    const observed = T(GROWTH.map((_, i) => i));
    const P = core(() => new Permutations(BEDS, 600000, 2026, "site.live"));
    const m = P.count, stats = new Int32Array(m), bins = new Map();
    let extreme = 0, last = 0;
    postMessage({ type: "setup", observed, m, total: P.total, exhaustive: P.exhaustive, growth: GROWTH, beds: BEDS, chosen: NEW });
    for (let k = 0; k < m; k++) {
      const v = (stats[k] = T(core(() => P.arrangement(k))));
      bins.set(v, (bins.get(v) || 0) + 1);
      if (v >= observed) extreme++;
      items++;
      // the histogram so far, at most every 25 ms
      if (now() - last > 25) { last = now(); postMessage({ type: "bins", k: k + 1, extreme, bins: [...bins] }); sample(); }
    }
    postMessage({ type: "bins", k: m, extreme, bins: [...bins] });
    const pv = core(() => P.pValue(observed, Array.from(stats)));
    const judged = { p: pv.p, extreme: pv.extreme, arrangements: pv.arrangements, exact: pv.exact };
    pv.free(); P.free();
    // the same test, 999 arrangements drawn from each seed
    const drawn = seeds.map((seed) => {
      const D = core(() => new Permutations(BEDS, 999, seed, "site.live"));
      const vals = Array.from({ length: D.count }, (_, k) => T(core(() => D.arrangement(k))));
      const q = core(() => D.pValue(observed, vals));
      const out = { seed, p: q.p, extreme: q.extreme, arrangements: q.arrangements, exact: q.exact };
      q.free(); D.free(); items += vals.length; sample();
      return out;
    });
    postMessage({ type: "row", row: { observed, m, extreme, judged, drawn } });
  },

  // TextTiling's run (src/notebook/tiling.js): four passages run together, or the reader's own text, made into tokens;
  // the gap scores of the block comparison, then the depth stage under each cutoff. The page counts both again.
  tiling({ text = "" }) {
    const { blockScores, tile } = fw.ground.lex;
    const own = text.trim().length > 0;
    const { words, at, tokens, terms } = tokenise(own ? text : SAMPLE);
    items = tokens.length;
    const scores = Array.from(core(() => blockScores(tokens, W, K, F)));
    sample(true);
    const cuts = scores.length ? CUTOFFS.map(({ id }) => {
      const t = core(() => tile(scores, WIDTH, ROUNDS, id, APART));
      const out = { id, smoothed: Array.from(t.smoothed), depths: Array.from(t.depths), boundaries: Array.from(t.boundaries) };
      t.free();
      return out;
    }) : [];
    postMessage({ type: "row", row: { own, text: own ? text : SAMPLE, words, at, tokens, terms, scores, cuts, starts: own ? [] : STARTS } });
  },

  // The bounds' run: the network the library compiles for its table D6 (two inputs, 0 to 15), and a box grown from the
  // point (8, 4) a half at a time. At each size, the bounds of its output "yes" over the box three ways: interval
  // propagation, linear relaxation, and branch and bound's exact maximum and minimum, each with a certificate that
  // verify checks and the point that attains it, which the page runs the network at.
  bounds({ centre = [8, 4], top = 8, step = 0.5 }) {
    const { make, know, ground } = fw;
    const t = core(() => make.data.fromRule("D6", 7)), net = t.reference, yes = t.classes.indexOf("yes");
    const decisions = [];
    for (let b = 0; b <= 15; b++) for (let a = 0; a <= 15; a++) decisions.push(core(() => ground.net.decide(net, [a, b])));
    postMessage({ type: "map", decisions, classes: t.classes, centre, top, text: ground.text.render(net) });
    // the least of yes is minus the most of minus yes
    const neg = (q) => (q === "0" ? "0" : q.startsWith("-") ? q.slice(1) : `-${q}`);
    const up = [Array.from({ length: t.classes.length }, (_, i) => (i === yes ? 1 : 0)), 0];
    const down = [up[0].map((v) => -v), 0];
    for (let k = 0; k * step <= top; k++) {
      // each end exact: a half is written as a fraction, since the library refuses a number that is not whole
      const r = k * step, q = (v) => (Number.isInteger(v) ? String(v) : `${v * 2}/2`);
      const box = centre.map((c) => [q(Math.max(0, c - r)), q(Math.min(15, c + r))]);
      const t0 = performance.now();
      const iv = core(() => know.bound.interval(net, box))[yes], lin = core(() => know.bound.linear(net, box))[yes];
      const hi = core(() => know.bound.complete(net, box, up)), lo = core(() => know.bound.complete(net, box, down));
      const verified = core(() => know.bound.verify(net, box, up, hi).length === 0 && know.bound.verify(net, box, down, lo).length === 0);
      // the network run at each certificate's point: it must give the bound itself
      const atHi = core(() => ground.net.forward(net, hi.x))[yes], atLo = core(() => ground.net.forward(net, lo.x))[yes];
      const us = (performance.now() - t0) * 1000;
      items++; sample();
      postMessage({ type: "step", step: { r, box, interval: iv, linear: lin, exact: [neg(`${lo.bound}`), `${hi.bound}`], hiX: hi.x, loX: lo.x, atHi, atLo, leaves: hi.leaves + lo.leaves, verified, us } });
    }
  },

  // The grow-and-shrink run: the network compiled for table D6 grown three ways that keep its function (a unit nobody
  // listens to, a unit split in two, an identity layer), then shrunk the same three ways in reverse. At each step the
  // network, its parameter count, whether it gives the first network's outputs at every point of the 16 by 16 square,
  // and whether it is the first network again, weight for weight.
  grow() {
    const { make, know, law, ground } = fw;
    const first = core(() => make.data.fromRule("D6", 7).reference);
    const domain = [0, 1].map(() => Array.from({ length: 16 }, (_, i) => i));
    const STEPS = [
      ["start", "the start", "The network compiled from rule table D6", (n) => n],
      ["grow", "a silent unit", "A unit nobody listens to, added last to L1, with weights 1 and −1 and bias 2, chosen freely", (n) => make.grow.addSilentUnit(n, "L1", [1, -1], 2)],
      ["grow", "a split", "The first unit of L1 split in two, each half sending half its weights", (n) => make.grow.splitUnit(n, "L1", 0)],
      ["grow", "a layer", "An identity layer after L1", (n) => make.grow.addIdentityLayer(n, "L1")],
      ["shrink", "no identity", "Identity layers removed", (n) => know.shrink.dropIdentityLayers(n)],
      ["shrink", "merged", "Proportional duplicates merged", (n) => know.shrink.mergeDuplicates(n)],
      ["shrink", "no silent unit", "Units nobody listens to removed", (n) => know.shrink.dropUnheard(n)],
    ];
    let net = first;
    for (const [kind, short, does, change] of STEPS) {
      const t0 = performance.now();
      const next = core(() => change(net));
      const same = core(() => law.table.sameFunction(first, next, domain));
      const params = core(() => String(law.count.params(next)));
      const back = core(() => next.equals(first));
      const step = { kind, short, does, layers: next.layers(), text: String(next), params, same, back, us: (performance.now() - t0) * 1000 };
      // the first network's own outputs at the square's points, for the page to hold its forward pass to
      if (kind === "start") step.outputs = core(() => { const o = []; for (const b of domain[1]) for (const a of domain[0]) o.push(ground.net.forward(first, [a, b]).join(" ")); return o; });
      if (net !== first && net !== next) net.free();
      net = next;
      items++; sample();
      postMessage({ type: "step", step });
    }
    if (net !== first) net.free();
    first.free();
  },

  // The symmetry run: the network compiled for table D6 moved by its symmetries, three moves by hand and then a copy
  // made at random, and the copy brought to its canonical form. Each move keeps what a relu network computes: a layer's
  // units put in another order, or a unit's weights and bias scaled by c > 0 and the next layer's weights from it by
  // 1/c. At each step the network, how many weights moved from the first one's, whether it gives the first one's outputs
  // at every point of the 16 by 16 square, and whether its canonical form is the first one's.
  sym() {
    const { make, law, ground } = fw;
    const first = core(() => make.data.fromRule("D6", 7).reference);
    const domain = [0, 1].map(() => Array.from({ length: 16 }, (_, i) => i));
    const form = core(() => law.sym.canonical(first));
    const units = first.layers()[0][0].length;
    const STEPS = [
      ["start", "the start", "The network compiled from rule table D6", (n) => n],
      ["move", "reordered", `L1's ${units} units put in the reverse order`, (n) => law.sym.permute(n, "L1", Array.from({ length: units }, (_, i) => units - 1 - i))],
      ["move", "× 3", "L1's second unit scaled by 3, and L2's weight from it by 1/3", (n) => law.sym.rescale(n, "L1", 1, 3)],
      ["move", "× 1/2", "L2's unit scaled by 1/2, and L3's weights from it doubled", (n) => law.sym.rescale(n, "L2", 0, "1/2")],
      ["copy", "a copy", "A symmetric copy of the start, made at random on seed 20261220: each hidden layer's units reordered and each scaled", () => law.sym.symmetricCopy(first, 20261220)],
      ["canon", "its form", "The copy's canonical form", (n) => law.sym.canonical(n)],
    ];
    let net = first;
    for (const [kind, short, does, change] of STEPS) {
      const t0 = performance.now();
      const next = core(() => change(net));
      const same = core(() => law.table.sameFunction(first, next, domain));
      const moved = core(() => law.count.editSize(first, next));
      const formed = core(() => law.sym.canonical(next));
      const canon = core(() => formed.equals(form));
      formed.free();
      const back = core(() => next.equals(first));
      const step = { kind, short, does, layers: next.layers(), text: String(next), weights: core(() => next.weights().length), moved, same, canon, back, us: (performance.now() - t0) * 1000 };
      // the first network's own outputs at the square's points, for the page to hold its forward pass to, and the form
      if (kind === "start") {
        step.outputs = core(() => { const o = []; for (const b of domain[1]) for (const a of domain[0]) o.push(ground.net.forward(first, [a, b]).join(" ")); return o; });
        step.form = String(form);
      }
      if (net !== first && net !== next) net.free();
      net = next;
      items++; sample();
      postMessage({ type: "step", step });
    }
    if (net !== first) net.free();
    form.free();
    first.free();
  },

  // The rules run (src/notebook/rules.js): a rule list, read on the page into the compiler's form, compiled by fastwsp
  // both ways it lays a list out, weighted and layered, and each network decided at every point of the 16 by 16 square
  rules({ list }) {
    const { make, ground, law } = fw;
    const domain = [0, 1].map(() => Array.from({ length: TOP + 1 }, (_, i) => i));
    for (const layout of ["weighted", "layered"]) {
      const t0 = performance.now();
      const net = core(() => make.build.compileRules(list.rules, list.def, ACTIONS, domain, layout));
      const decisions = core(() => POINTS.map((x) => ground.net.decide(net, x)));
      const row = { layout, layers: net.layers(), text: String(net), params: core(() => String(law.count.params(net))), decisions, us: (performance.now() - t0) * 1000 };
      net.free();
      items++; sample();
      postMessage({ type: "row", row });
    }
  },

  // The repair run (src/notebook/repair.js): table D5's network with each of five faults planted, and nine ways to mend
  // each, three that read the rules and six of the host's arms, every result scored by the host on its report part
  repair() {
    repairs(fw, (m) => postMessage(m), core, () => { items++; sample(); });
  },
};

onmessage = async ({ data: { run, options } }) => {
  try {
    clock = performance.now();
    if (!RUNS[run]) throw new Error(`no run named ${run}`);
    sample(true);
    if (run === "stream" && !navigator.storage?.getDirectory) throw new Error("this browser offers no private file system (OPFS) to a Worker");
    await RUNS[run](options || {});
    sample(true);
    postMessage({ type: "done", t: now(), memory: memory(), peak, items, opfs, spent: { ...spent } });
  } catch (e) {
    postMessage({ type: "error", message: e?.message || String(e) });
  }
};
