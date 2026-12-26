import { measure } from "@fastwsp/fastwsp";
const { Chain, Ledger, sha256, firstBreak } = measure.ledger;

function check(records) {
  const at = firstBreak(records);
  return at === null ? "the chain holds" : `breaks at record ${at}`;
}

const ledger = new Ledger();
for (const [candidate, score] of [["x", "5/8"], ["y", "1/2"]]) {
  ledger.append("evaluate", [["in.candidate", candidate], ["out.score", score]]);
}
ledger.end();
const records = ledger.records;
console.log(new TextDecoder().decode(records[1]).replace(/\n$/, ""));
console.log("sha256 of record 0:", sha256(records[0]));
console.log("head:", ledger.head);
console.log(check(records));
const changed = new TextDecoder().decode(records[0]).replace("5/8", "3/4");
records[0] = new TextEncoder().encode(changed);
console.log("record 0 changed:", check(records));

let chain = new Chain();
const kept = [chain.append("evaluate", [["in.candidate", "x"], ["out.score", "5/8"]])];
chain = Chain.resume(chain.head, chain.count);
kept.push(
  chain.append("evaluate", [["in.candidate", "y"], ["out.score", "1/2"]]),
  chain.end(),
);
const joined = kept.flatMap((b) => [...b]), whole = [...ledger.bytes()];
const equal = joined.length === whole.length && joined.every((x, i) => x === whole[i]);
const same = equal ? "yes" : "no";
console.log(
  `a chain kept as its head, resumed: ${chain.count} records, the ledger's bytes: ${same}`,
);
