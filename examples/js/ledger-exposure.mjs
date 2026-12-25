import { measure } from "@fastwsp/fastwsp";
const { Exposure, exposure, verifyExposure } = measure.ledger;

// what a refusal says, or that the thing was accepted
const refusal = (run) => {
  try {
    run();
    return "accepted";
  } catch (e) {
    return `${e.name}: ${e.message}`;
  }
};
// what a checker says: that it holds, or its first reason
const verdict = (reasons) => (reasons.length ? `fails: ${reasons[0]}` : "holds");
const items = (names) => names.map((name) => new TextEncoder().encode(name));

// the village shop's old till and its new one price every item alike but honey and eggs,
// which the new one rounds another way: there the two routes can differ. A comparison of
// the two tills met the day's sales, one call a sale
const differ = items(["honey", "eggs"]);
const day = items(["bread", "jam", "bread", "honey", "milk", "honey", "eggs"]);
const met = exposure(day, differ);
const told = (e) => `${e.sight}, ${e.exposed} of ${e.calls} calls, share ${e.share ?? "none"}`;
console.log(`the day: ${told(met)}`);
console.log(`  counts ${met.counts.join(",")}: ${met.met} of the ${differ.length} items met`);
const size = `${met.bytes().length} bytes`;
console.log(`  an ${met.kind} record of ${size}, digest ${met.digest().slice(0, 16)}`);

// a morning that sold neither, where tills that agree would say nothing of where they
// differ; where nothing differs there is nothing to be exposed to; and no sales at all
console.log(`the morning: ${told(exposure(items(["bread", "jam", "bread"]), differ))}`);
console.log(`with nothing differing: ${told(exposure(day, []))}`);
console.log(`no sales: ${told(exposure([], differ))}`);

// the sales cut in two at any place: the counts of the parts add up to the day's
const [am, pm] = [exposure(day.slice(0, 4), differ), exposure(day.slice(4), differ)];
const added = am.counts.map((c, i) => c + pm.counts[i]);
console.log(`cut after four sales: ${am.counts.join(",")} and ${pm.counts.join(",")}`);
console.log(`  together ${added.join(",")}, the day's ${met.counts.join(",")}`);
// any order of the sales changes only their digest
const back = exposure([...day].reverse(), differ);
const sameCounts = back.counts.join(",") === met.counts.join(",");
console.log(`the day backwards: the same counts: ${sameCounts}`);
console.log(`  the same digest of the sales: ${back.callsDigest === met.callsDigest}`);

// the checker counts again by the plain method, a pass over the sales for each item, and
// finds what a forged record says
console.log(`the day's record: ${verdict(verifyExposure(day, differ, met))}`);
const forged = new Exposure(met.calls, met.callsDigest, met.differDigest, [2, 0]);
console.log(`eggs said unmet: ${verdict(verifyExposure(day, differ, forged))}`);

// refused: an item given twice among those that differ, and more counted than sold
console.log(`honey twice: ${refusal(() => exposure(day, items(["honey", "honey"])))}`);
const over = () => new Exposure(2, met.callsDigest, met.differDigest, [2, 1]);
console.log(`3 counted of 2 sales: ${refusal(over)}`);
