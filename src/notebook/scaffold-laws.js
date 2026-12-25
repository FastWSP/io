// fastwsp's second notebook, FASTWSP-SCAFFOLD.ipynb, run again in JavaScript: each of its code cells, through fastwsp's
// WebAssembly build, printing what the notebook's Python prints, line for line. The page (scaffold.js) runs it in a
// Worker and sets what each cell printed here beside what it printed when the notebook was stored; the site's test
// runs it in Node against the same stored output (tests/site.test.mjs). Each law's claim, its codes and the test that
// holds it are the notebook's, read from its stored output (`laws`); what runs here is each law's body, and a law is
// green only when its body has run to its end.
//
//   cells(fw, laws, sha256) -> an async generator of { cell, printed }, one for each code cell, in order; a law whose
//   body fails stops it, as an unmet law stops the notebook

const pad = (s, n) => String(s).padEnd(n);
const assert = (ok, what) => { if (!ok) throw new Error(`not held: ${what}`); };
const product = (...xs) => xs.reduce((acc, x) => acc.flatMap((a) => x.map((v) => [...a, v])), [[]]);
const range = (a, b) => Array.from({ length: b - a }, (_, i) => a + i);
// a rational as the library writes it, "p" or "p/q" in lowest terms with q > 0, read as two BigInts
const q = (s) => { const [n, d = "1"] = String(s).split("/"); return [BigInt(n), BigInt(d)]; };
const le = (a, b) => { const [an, ad] = q(a), [bn, bd] = q(b); return an * bd <= bn * ad; };
const gcd = (a, b) => { a = a < 0n ? -a : a; b = b < 0n ? -b : b; while (b) [a, b] = [b, a % b]; return a; };
const same = (a, b) => a.length === b.length && a.every((x, i) => x === b[i]);

export async function* cells(fw, laws, sha256) {
  const { registry, ground, law: L, know, make } = fw;
  const { parse, render } = ground.text;
  const CAPS = new Map(registry.capabilities().map((c) => [c.code, c]));
  const RANK = new Map(registry.strata().map((s) => [s.name, s.rank]));
  let out = [], held = 0;
  const print = (...lines) => out.push(lines.join(" "));
  const flush = () => { const printed = out.join("\n"); out = []; return printed; };
  // the notebook's `law`: run the body if fastwsp implements every capability it names, else record it as pending
  const law = async (body) => {
    const l = laws[held];
    const codes = l.codes.map((c) => { const k = CAPS.get(c); assert(k, `the registry holds ${c}`); return k; });
    let state = "pending";
    if (codes.every((c) => c.status === "implemented")) { await body(); state = "green"; }
    held += 1;
    print(`law ${pad(held, 2)}  ${pad(state, 7)}  ${l.codes.join(" ") || "the registry"}\n    ${l.claim}\n    held by ${l.held_by}`);
    return state;
  };
  const states = [];
  const run = async (body) => states.push(await law(body));

  // 1. how the notebook holds its laws
  print(`${CAPS.size} capabilities, ${[...CAPS.values()].filter((c) => c.status === "implemented").length} implemented`);
  yield { cell: 1, printed: flush() };

  // 2. four relations, not one: Parnas's levels, the transitive reduction
  const RESTS = new Map([...CAPS].map(([code, c]) => [code, c.restsOn]));
  const levels = (rests) => {
    const level = new Map(), left = new Map(rests);
    while (left.size) {
      const ready = [...left].filter(([, on]) => on.every((b) => level.has(b))).map(([a]) => a);
      if (!ready.length) throw Object.assign(new Error("rests-on has a loop"), { among: [...left.keys()].sort() });
      for (const a of ready) { level.set(a, 1 + Math.max(-1, ...left.get(a).map((b) => level.get(b)))); left.delete(a); }
    }
    return level;
  };
  const below = (rests, level) => {
    const under = new Map();
    for (const a of [...rests.keys()].sort((x, y) => level.get(x) - level.get(y))) under.set(a, new Set(rests.get(a).flatMap((b) => [b, ...under.get(b)])));
    return under;
  };
  const reduction = (rests, under) => new Map([...rests].map(([a, on]) => [a, on.filter((b) => !on.some((x) => x !== b && under.get(x).has(b)))]));
  await run(() => {
    for (const [a, c] of CAPS) for (const b of [...c.restsOn, ...c.carries]) assert(RANK.get(CAPS.get(b).stratum) <= RANK.get(c.stratum), `${a} on ${b}`);
  });
  await run(() => {
    const level = levels(RESTS);
    assert(level.size === CAPS.size && level.get("NUM-RATIONAL") === 0, "every capability has a level");
    let placed = true;
    try { levels(new Map([["A", []], ["B", ["A", "C"]], ["C", ["B"]], ["D", ["C"]]])); } catch (e) { placed = false; assert(same(e.among, ["B", "C", "D"]), "the loop is named"); }
    assert(!placed, "a planted loop was placed");
  });
  await run(() => {
    const level = levels(RESTS), under = below(RESTS, level), kept = reduction(RESTS, under);
    for (const [a, on] of RESTS) for (const b of on) assert(!kept.get(a).includes(b) === on.some((x) => x !== b && under.get(x).has(b)), `${a} on ${b}`);
    assert(same(kept.get("SHRINK-DEAD"), ["BOUND-UNIT-STATUS"]), "the tree under SHRINK-DEAD");
  });
  await run(() => {
    const under = below(RESTS, levels(RESTS));
    for (const [a, c] of CAPS) for (const b of c.checkedBy) assert(!under.get(b).has(a), `${b} checks ${a}`);
  });
  yield { cell: 3, printed: flush() };

  {
    const level = levels(RESTS), under = below(RESTS, level), kept = reduction(RESTS, under);
    const count = (field) => [...CAPS.values()].reduce((n, c) => n + c[field].length, 0);
    print(`rests on ${count("restsOn")}, ${[...kept.values()].reduce((n, x) => n + x.length, 0)} of them in the tree; carries ${count("carries")}; checked by ${count("checkedBy")}`);
    for (let i = 0; i <= Math.max(...level.values()); i++) {
      const n = [...level.values()].filter((v) => v === i).length;
      print(`level ${i}: ${String(n).padStart(2)} ${n === 1 ? "capability" : "capabilities"}`);
    }
    print("\nThe tree below SHRINK-DEAD:");
    const draw = (a, seen, depth = 0) => {
      print("    ".repeat(depth) + a + (seen.has(a) ? "  (drawn above)" : ""));
      if (!seen.has(a)) { seen.add(a); for (const b of kept.get(a)) draw(b, seen, depth + 1); }
    };
    draw("SHRINK-DEAD", new Set());
  }
  yield { cell: 4, printed: flush() };

  // 3. from the greatest common divisor to the canonical form
  await run(() => {
    for (const [n, d] of product(range(-12, 13), range(-12, 13).filter((d) => d))) {
      const r = new ground.num.Rational(n, d), num = BigInt(r.numerator), den = BigInt(r.denominator);
      assert(den > 0n && gcd(num, den) === 1n, `${n}/${d} reduced`);
      assert(num * BigInt(d) === BigInt(n) * den, `${n}/${d} kept`);
    }
  });
  const RELU = "arch 2-3-1 relu linear\nL1.W[:, :] = [1, 2, -1, 3, 2, -2]\nL1.b[:] = [0, 1, -1]\nL2.W[:, :] = [1, -2, 3]\nL2.b[:] = [1]\n";
  const TANH = "arch 2-2-1 tanh linear\nL1.W[:, :] = [1, 2, 3, 4]\nL1.b[:] = [0, 1]\nL2.W[:, :] = [1, 1]\nL2.b[:] = [0]\n";
  await run(() => {
    const relu = parse(RELU), tanh = parse(TANH), form = (net) => render(L.sym.canonical(net));
    for (const order of [[0, 1, 2], [2, 0, 1], [1, 2, 0]]) assert(form(L.sym.permute(relu, "L1", order)) === form(relu), "a reordering");
    for (const [unit, c] of product(range(0, 3), ["2", "1/3", "7"])) assert(form(L.sym.rescale(relu, "L1", unit, c)) === form(relu), "a rescaling");
    for (const unit of range(0, 2)) assert(form(L.sym.flip(tanh, "L1", unit)) === form(tanh), "a flip");
    assert(form(L.sym.permute(tanh, "L1", [1, 0])) === form(tanh), "a reordering of tanh units");
  });
  await run(() => {
    const relu = parse(RELU);
    let refused = false;
    try { L.sym.rescale(relu, "L1", 0, "-2"); } catch (e) { refused = e.name === "OutsideDomain"; if (!refused) throw e; }
    assert(refused, "a rescaling by -2 was accepted");
    const byHand = parse(RELU.replace("[1, 2, -1, 3", "[-2, -4, -1, 3").replace("L2.W[:, :] = [1,", "L2.W[:, :] = [-1/2,"));
    const grid = [range(-2, 3), range(-2, 3)];
    assert(!L.table.sameFunction(relu, byHand, grid), "the function changes");
    assert(render(L.sym.canonical(byHand)) !== render(L.sym.canonical(relu)), "the canonical form changes");
  });
  yield { cell: 6, printed: flush() };

  // 4. from intervals to dead units
  const NET3 = "arch 2-3-1 relu linear\nL1.W[:, :] = [1, 1, -1, -1, 1, -1]\nL1.b[:] = [0, -5, 0]\nL2.W[:, :] = [1, 1, 1]\nL2.b[:] = [0]\n";
  const BOX = [[0, 2], [0, 2]];
  const HALF = ["0", "1/2", "1", "3/2", "2"], GRID = [HALF, HALF];
  await run(() => {
    const net = parse(NET3), bounds = know.bound.interval(net, BOX);
    for (const x of product(...GRID)) ground.net.forward(net, x).forEach((y, i) => assert(le(bounds[i][0], y) && le(y, bounds[i][1]), `the output at ${x}`));
  });
  await run(() => {
    const net = parse(NET3);
    assert(JSON.stringify(know.bound.unitStatus(net, BOX)) === JSON.stringify([["active", "dead", "unstable"], null]), "the units' status");
    const shrunk = know.shrink.dropDead(net, BOX);
    assert(same(shrunk.widths, [2, 2, 1]) && L.table.sameFunction(net, shrunk, GRID), "dead units dropped");
  });
  await run(() => {
    const byHand = parse("arch 2-1-1 relu linear\nL1.W[:, :] = [1, 1]\nL1.b[:] = [0]\nL2.W[:, :] = [1]\nL2.b[:] = [0]\n");
    assert(!L.table.sameFunction(parse(NET3), byHand, GRID), "the unstable unit matters");
  });
  yield { cell: 8, printed: flush() };

  // 5. grow and shrink as inverses
  const BASE = "arch 2-2-2-1 relu relu linear\nL1.W[:, :] = [1, 2, -1, 1]\nL1.b[:] = [0, 1]\nL2.W[:, :] = [1, -1, 2, 1]\nL2.b[:] = [1, 0]\nL3.W[:, :] = [1, -3]\nL3.b[:] = [2]\n";
  const DOMAIN = [range(-2, 3), range(-2, 3)];
  await run(() => {
    const base = parse(BASE), grown = make.grow.addSilentUnit(base, "L1", ["5", "-7"], "3");
    assert(same(grown.widths, [2, 3, 2, 1]) && L.table.sameFunction(base, grown, DOMAIN), "a silent unit");
    assert(render(know.shrink.dropUnheard(grown)) === render(base), "given back");
  });
  await run(() => {
    const base = parse(BASE);
    for (const [layer, unit] of [["L1", 0], ["L1", 1], ["L2", 0]]) {
      const grown = make.grow.splitUnit(base, layer, unit);
      assert(L.table.sameFunction(base, grown, DOMAIN) && render(know.shrink.mergeDuplicates(grown)) === render(base), `${layer} unit ${unit} split`);
    }
  });
  await run(() => {
    const base = parse(BASE);
    for (const after of ["L1", "L2"]) {
      const grown = make.grow.addIdentityLayer(base, after);
      assert(grown.widths.length === 5 && L.table.sameFunction(base, grown, DOMAIN), `an identity layer after ${after}`);
      assert(render(know.shrink.dropIdentityLayers(grown)) === render(base), "given back");
    }
  });
  await run(() => {
    const base = parse(BASE), grown = make.grow.addSilentInput(base);
    assert(same(grown.widths, [3, 2, 2, 1]), "an input added");
    for (const x of product(...DOMAIN)) for (const v of ["-5", "0", "7/3"]) assert(same(ground.net.forward(grown, [...x, v]), ground.net.forward(base, x)), `at ${x}, ${v}`);
    assert(render(know.shrink.dropUnheardInput(grown, 2)) === render(base), "given back");
  });
  yield { cell: 10, printed: flush() };

  // 6. threshold logic: xor is parity, and parity is a symmetric function
  await run(() => assert(render(make.build.xor()) === render(make.build.parity(2)), "xor is parity of two"));
  await run(() => { for (let n = 1; n <= 8; n++) assert(render(make.build.compileSymmetric(range(0, n + 1).map((s) => s % 2))) === render(make.build.parity(n)), `parity(${n})`); });
  yield { cell: 12, printed: flush() };

  // 7. folds: one law over every fold, by the folds' bytes
  const bytes = (f) => Array.from(f.bytes()).join(",");
  const foldLaw = (empty, add, n, inOrder) => {
    const of = (lo, hi) => { const f = empty(); for (let i = lo; i < hi; i++) add(f, i); return f; };
    const joined = (f, ...others) => { for (const g of others) f.merge(g); return f; };
    const one = bytes(of(0, n));
    let orderMatters = false;
    for (let i = 0; i <= n; i++) for (let j = i; j <= n; j++) {
      assert(bytes(joined(empty(), of(0, i))) === bytes(of(0, i)) && bytes(of(0, i)) === bytes(joined(of(0, i), empty())), "the empty fold");
      const ab = bytes(joined(of(0, i), of(i, j))), ba = bytes(joined(of(i, j), of(0, i)));
      const left = bytes(joined(joined(of(0, i), of(i, j)), of(j, n))), right = bytes(joined(of(0, i), joined(of(i, j), of(j, n))));
      assert(left === right && right === one, "associative, and the one pass");
      if (!inOrder) assert(ab === ba, "commutes");
      orderMatters ||= ab !== ba;
    }
    assert(orderMatters === inOrder, "the order matters only where it should");
  };
  const STREAM = range(0, 12).map((i) => [(7 * i + 3) % 5, (3 * i + 1) % 5, (i % 3) % 2]);
  await run(() => {
    const net = parse("arch 2-2 linear\nL1.W[:, :] = [1, -1, -1, 1]\nL1.b[:] = [0, 0]\n");
    for (const keep of ["all", "only class 1"]) foldLaw(() => new L.table.AgreementFold(net, "exact", keep), (f, i) => f.add(STREAM[i].slice(0, 2), STREAM[i][2]), STREAM.length, false);
  });
  await run(() => {
    const net = parse("arch 2-3 linear\nL1.W[:, :] = [1, 0, 0, 1, 1, 1]\n");
    for (const [keep, inOrder] of [["all", false], ["last 5", true]]) foldLaw(() => new L.table.SupportFold(net, [range(0, 5), range(0, 5)], 2, keep), (f, i) => f.add(STREAM[i].slice(0, 2), STREAM[i][2]), STREAM.length, inOrder);
  });
  yield { cell: 14, printed: flush() };

  // 8. the composition laws, with each exception named
  const GUARANTEE = [
    ["TABLE-AGREEMENT", "TABLE-KEEP", "the fold refuses the k commonest, so only exact keeps"],
    ["TABLE-SUPPORT", "TABLE-KEEP", "the fold refuses the k commonest, so only exact keeps"],
    ["DATA-COUNT-THEN-COMPILE", "TABLE-KEEP", "exact with all, only and last; bounded with the k commonest"],
    ["STAT-SELECTIVE", "TABLE-KEEP", "the fold refuses the k commonest, so only exact keeps"],
    ["STAT-SELECTIVE-LEAN", "TABLE-KEEP", "the fold refuses the k commonest, so only exact keeps"],
    ["ORACLE-HOST", "ORACLE-BATCH", "the seed picks the batch, and the score on it is exact"],
    ["LEDGER-REPLAY", "ORACLE-BATCH", "replay needs the batches reproducible from the seed"],
    ["STAT-INFORMATION-GAIN", "NUM-LOG2-FIXED", "its stated error is enclosed, and an order is read only where the ends are apart"],
    ["RANK-DCG", "NUM-LOG2-FIXED", "its stated error is enclosed: each term lies between the ends it gives"],
    ["RANK-NDCG", "NUM-LOG2-FIXED", "its stated error is enclosed: each quotient is of two intervals that hold the DCGs"],
    ["LEX-PUNKT", "NUM-LOG2-FIXED", "its stated error is enclosed, and a verdict is read only where the ends clear the threshold"],
    ["LEX-DUNNING", "NUM-LOG2-FIXED", "its stated error is enclosed, and a threshold is read only where the ends clear it"],
    ["RANK-MATCH", "NUM-LOG2-FIXED", "its stated error is in the slack, and a lead is read only where it clears the margin and the slack"],
    ["RANK-MATCH", "RANK-BM25", "a score's distance below the real one is the slack, and a lead is read only where it clears the margin and the slack"],
    ["DATA-BAYES-PREFIX", "NUM-LOG2-FIXED", "its stated error is in the width, and a prefix is read only where the lead clears the bar and the width"],
    ["DATA-BAYES-PREFIX", "DATA-NAIVE-BAYES", "each score's distance below the real one is in the width, and a prefix is read only where the lead clears the bar and the width"],
    ["TALLY-ASSOCIATION", "NUM-LOG2-FIXED", "its stated error is enclosed: each end is widened past it, and the order and the threshold are exact"],
    ["VEC-SPACE", "VEC-INT8", "a guard reads only the coding and the dimension of a set, never a code"],
    ["VEC-SPACE", "VEC-INT16", "a guard reads only the coding and the dimension of a set, never a code"],
  ];
  const COST = [
    ["BUILD-RECIPE", "BUILD-TRUTH-TABLE", "a truth table's recipe holds its rows"],
    ["DATA-TWINS", "DATA-RULE-TABLE", "a twin is made of the table it is given"],
    ["LEDGER-REPLAY", "DATA-RULE-TABLE", "replay rebuilds only the eight catalogue tables"],
    ["SAMPLE-QUANTILE", "WIDE-INTEGER", "the wide numbers are held to a fixed number of limbs"],
    ["SAMPLE-QUANTILE", "WIDE-RATIONAL", "the wide numbers are held to a fixed number of limbs"],
    ["ARM-TRAINED", "NUM-FLOAT", "Float's arithmetic only, one operation at a time"],
    ["TASK-PROBLEMS", "TABLE-SAME-FUNCTION", "over the domain the task holds: a pass a point"],
    ["TASK-PROBLEMS", "READ-GRADE", "over the domain the task holds: a pass a point"],
    ["PROTOCOL-RUN", "TABLE-EXHAUSTIVE", "over the domain the task holds: a pass a point"],
    ["TALLY-ASSOCIATION", "TALLY-PAIRS", "reads four counts of a fold already made"],
    ["WIDE-FLOAT", "WIDE-INTEGER", "one division whose quotient is one digit, and products with at most 17 limbs"],
    ["WIDE-FLOAT", "WIDE-RATIONAL", "one division whose quotient is one digit, and products with at most 17 limbs"],
  ];
  const SCOPE = [
    ["SYM-COPY", "SYM-RESCALE", "rescales ReLU units only"],
    ["SYM-COPY", "SYM-SIGN-FLIP", "flips tanh units only"],
    ["READ-GENERAL", "READ-STRUCTURE", "synthesizes where the structure reader reads nothing"],
  ];
  const composition = (wider, held) => {
    const named = new Set(held.map(([a, b]) => `${a} ${b}`));
    const broken = [...CAPS].flatMap(([a, c]) => c.restsOn.filter((b) => wider(c, CAPS.get(b)) && !named.has(`${a} ${b}`)).map((b) => `${a} -> ${b}`));
    const stale = held.filter(([a, b]) => !(CAPS.get(a).restsOn.includes(b) && wider(CAPS.get(a), CAPS.get(b)))).map(([a, b]) => `${a} -> ${b}`);
    return [broken, stale];
  };
  const none = ([broken, stale]) => assert(!broken.length && !stale.length, `broken ${broken}, stale ${stale}`);
  await run(() => none(composition((a, b) => a.g > b.g, GUARANTEE)));
  await run(() => none(composition((a, b) => a.c > b.c, COST)));
  await run(() => none(composition((a, b) => b.code !== "NUM-RATIONAL" && a.s > b.s, SCOPE)));
  for (const [name, held] of [["guarantee", GUARANTEE], ["cost", COST], ["scope", SCOPE]]) {
    print(`\n${name}: ${held.length} edges, each with its reading`);
    for (const [a, b, why] of held) print(`  ${a} -> ${b}: ${why}`);
  }
  yield { cell: 16, printed: flush() };

  // 9. what the reuse has cost: Network.random draws what it drew before, digest for digest
  await run(async () => {
    const least = -(2n ** 127n), most = 2n ** 127n - 1n;
    const cases = [
      [[2, 125, 1], [1, 2, 3, 4, 5], [1], "1a4f1fc8d7056d2e35c43b68d72c9e6d4e1a25764ba7b84853018936d05d0f2a"],
      [[9, 1000, 1], [1, 2], [1], "c9c3d288ae998b267bad0593fc919a4dcd57a7bfba0e2ea13d77e56b4ddbf71f"],
      [[3, 81, 1], [1, 2], [1, 2], "e23197b7b58096f42b3a679d453f3d6b6b2ed8c387c02b7882e054755e35fc64"],
      [[1, 144], range(1, 13), [1], "706b7a17fc8a0a489cdb8f4ead1489fe595ea37f742d2405822d50e7ccbe9a91"],
      [[1, 1, 1], range(-2000, 2001).filter((n) => n), range(1, 41), "48bbc385f1621e8c639de4d0acd61dddc087d92ba8b978bd95a2ec6f844dba80"],
      [[2, 100, 1], [least, most, -1, 1], [1, most], "35973b7b0c8f7c0e053a097f911c36e0293720d30da6ecd04dd00ee0cffbeb2d"],
    ];
    for (const [widths, nums, dens, digest] of cases) assert((await sha256(render(ground.net.Network.random(widths, 20261220, nums, dens)))) === digest, `widths ${widths}`);
  });
  yield { cell: 18, printed: flush() };

  const green = states.filter((s) => s === "green").length;
  print(`${states.length} laws: ${green} green, ${states.length - green} pending; each held in the gate by the test it names`);
  yield { cell: 20, printed: flush() };
}

// a text's SHA-256, in hex, by the platform's own Web Crypto (a Worker's and Node's alike)
export const sha256 = async (text) => [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text)))].map((b) => b.toString(16).padStart(2, "0")).join("");
