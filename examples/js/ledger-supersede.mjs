import { measure } from "@fastwsp/fastwsp";
const { Ruling, Succession, inForce, verifyInForce } = measure.ledger;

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

// the parish council's rulings on market day: each replaces the one before it by its id,
// the SHA-256 of its bytes, and the first replaces none, written as 64 zeros
const ZERO = "0".repeat(64);
const short = (id) => id.slice(0, 8);
const first = new Ruling("market day", ZERO, "saturday");
const second = new Ruling("market day", first.id, "friday");
const told = (r) => `${r.body}, ${r.bytes().length} bytes, id ${short(r.id)}`;
console.log(`the first ruling: ${told(first)}`);
console.log(`  the second replaces ${short(second.replaces)}: ${told(second)}`);

// how the key stands in the minutes: one chain, its last ruling in force; a ruling written
// down twice counts once
const minutes = [second, first, first];
const bodies = new Map([first, second].map((r) => [r.id, r.body]));
const now = inForce(minutes, "market day");
const chain = now.ids.map(short).join(" then ");
console.log(`market day: ${now.standing}, ${chain}; in force: ${bodies.get(now.inForce)}`);
const size = `${now.bytes().length} bytes`;
console.log(`  a ${now.kind} record of ${size}, digest ${now.digest().slice(0, 16)}`);
// here another order of the list, and the list joined with itself, give the same bytes
const again = inForce([first, second, second, first], "market day");
const same = again.digest() === now.digest();
console.log(`  in another order and joined with itself: the same: ${same}`);

// two rulings that replace one id fork the key: the fork is named, never resolved
const third = new Ruling("market day", first.id, "thursday");
const fork = inForce([first, second, third], "market day");
const both = fork.ids.map(short).join(" and ");
const at = `${fork.standing} at ${short(fork.replaces)}`;
console.log(`with thursday also replacing saturday: ${at}`);
console.log(`  ${both} replace it; in force: ${fork.inForce ?? "none"}`);
// a ruling whose predecessor is not in the list leaves a link missing, and a key no
// ruling carries is absent
const torn = inForce([second], "market day");
const link = `${short(torn.ids[0])} replaces ${short(torn.replaces)}`;
console.log(`friday alone: ${torn.standing}, ${link}`);
console.log(`fair day: ${inForce(minutes, "fair day").standing}`);

// a ruling is read back from its own bytes, to the same id
const read = Ruling.read(second.bytes());
console.log(`friday read back: ${read.body}, the same id: ${read.id === second.id}`);
// the checker reads the list alone: the true chain holds, and a chain of saturday alone,
// which says nothing was replaced, does not
console.log(`the chain: ${verdict(verifyInForce(minutes, "market day", now))}`);
const stale = new Succession("market day", "chain", undefined, [first.id]);
const wrong = verifyInForce(minutes, "market day", stale);
console.log(`saturday alone in force: ${verdict(wrong)}`);

// refused: a ruling with no key, one that replaces what is not an id, and bytes that are
// not a ruling's own
console.log(`no key: ${refusal(() => new Ruling("", ZERO, "monday"))}`);
const named = refusal(() => new Ruling("market day", "saturday", "monday"));
console.log(`replacing "saturday": ${named}`);
const cut = second.bytes().slice(0, 40);
console.log(`the first 40 bytes of friday: ${refusal(() => Ruling.read(cut))}`);
