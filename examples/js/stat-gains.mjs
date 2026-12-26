import { make, measure, search } from "@fastwsp/fastwsp";
const { Host, Budget, Batch } = measure.oracle;
const { gains } = measure.stat;
const { randomSearch, reference } = search.arm;

const t = make.data.fromRule("D5");
const parts = make.data.split(t, 20261204);
const hot = make.fault.plant(t.reference, "hot_unit", { unit: 3 });
const batched = new Host(t, parts, new Budget(20), { batch: new Batch(8), seed: 20261204 });
const searched = randomSearch(batched, hot, 2, 20261204);
const repaired = reference(new Host(t, parts, new Budget(20)), hot, t.reference);
let g = gains(searched);
console.log(
  `random search: seen ${g.seen}, true ${g.true}, ` +
    `held out ${g.heldOut}, in place ${g.inPlace}`,
);
console.log(`  recovery ${g.recovery}`);
g = gains([searched, repaired]);
console.log(
  `mean with the reference repair: true ${g.true}, ` +
    `held out ${g.heldOut}, in place ${g.inPlace}`,
);
console.log(`  recovery ${g.recovery}, full repairs ${g.full} of ${g.runs}`);
