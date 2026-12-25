import { ground } from "@fastwsp/fastwsp";
const { HeavyFold, checkHeavy } = ground.tally;

// what a refusal says, or that the thing was accepted
const refusal = (run) => {
  try {
    run();
    return "accepted";
  } catch (e) {
    return `${e.name}: ${e.message}`;
  }
};
// the kinds a notebook holds, each with its counter
const held = (fold) => fold.items().map(([kind, n]) => `${kind} ${n}`).join(", ");

// a bird table watched through one day, each visit noted by the bird's kind
const morning = ["sparrow", "tit", "sparrow", "robin", "sparrow", "tit", "sparrow", "finch"];
const afternoon = ["robin", "robin", "wren", "robin", "sparrow", "finch", "sparrow"];
const visits = [...morning, ...afternoon];
// the true counts, taken here plainly to compare, each kind as it was first seen
const kinds = [...new Set(visits)];
const count = (kind) => visits.filter((visit) => visit === kind).length;
const counted = kinds.map((kind) => `${kind} ${count(kind)}`).join(", ");
console.log(`${visits.length} visits: ${counted}`);

// a notebook with room for 3 counters: a visit by a kind with none, all 3 taken, takes 1
// from every counter and is not kept, and a counter at 0 is freed
const day = new HeavyFold(3);
day.push(visits);
const sums = `seen ${day.seen()}, kept ${day.kept()}, slack ${day.slack()}`;
console.log(`held: ${held(day)}; ${sums}`);
// each true count lies between the kind's counter and that counter with the slack
const bound = (fold, kind) => {
  const [floor, ceiling] = [fold.floor(kind), fold.ceiling(kind)];
  return `${kind} ${count(kind)}: ${floor} to ${ceiling}`;
};
const bounds = (fold, some) => some.map((kind) => bound(fold, kind)).join(", ");
console.log(`  ${bounds(day, kinds)}`);
// every kind seen more than 15/4 times holds a counter
const many = kinds.filter((kind) => count(kind) * 4 > visits.length);
const holding = many.map((kind) => `${kind} ${day.floor(kind) > 0}`).join(", ");
console.log(`  seen more than 15/4 times: ${holding}`);
console.log(`  checked against the visits: ${checkHeavy(visits, day)}`);

// the morning's notebook and the afternoon's, merged: within the bound, though not the
// notebook of the whole day
const am = new HeavyFold(3);
am.push(morning);
const pm = new HeavyFold(3);
pm.push(afternoon);
am.merge(pm);
console.log(`two notebooks merged: ${held(am)}; slack ${am.slack()}`);
console.log(`  ${bounds(am, ["tit", "finch"])}`);
const same = am.digest() === day.digest();
console.log(`  the whole day's notebook: ${same}; checked: ${checkHeavy(visits, am)}`);
// a notebook of 3 counters merges only with another of 3
const one = (some) => {
  const fold = new HeavyFold(1);
  fold.push(some);
  return fold;
};
const robin = one(["robin"]);
console.log("  merged with a notebook of 1 counter:");
console.log(`    ${refusal(() => am.merge(robin))}`);

// merging is not associative: three short watches with one counter, merged two ways
const first = one(["robin"]);
first.merge(one(["wren"]));
first.merge(one(["finch"]));
const rest = one(["wren"]);
rest.merge(one(["finch"]));
robin.merge(rest);
console.log("robin, wren and finch merged:");
console.log(`  the first two first, ${held(first)}; the last two first, ${held(robin)}`);

// its bytes are ledger fields; read checks their form and not their truth
const data = day.bytes();
const digest = day.digest();
const read = HeavyFold.read(data);
console.log(`${data.length} bytes, digest ${digest.slice(0, 16)}`);
console.log(`  read back the same: ${read.digest() === digest}`);
// a copy with the sparrow's counter raised from 4 to 7: its form reads, and the checker
// finds it above the sparrow's 6 visits
const text = new TextDecoder().decode(data);
const raised = text.replace("sparrow\ncount 1\n4\n", "sparrow\ncount 1\n7\n");
const forged = HeavyFold.read(new TextEncoder().encode(raised));
console.log(`  sparrow at ${forged.floor("sparrow")}: checked ${checkHeavy(visits, forged)}`);
for (const value of [day, am, pm, robin, first, rest, read, forged]) value.free();
