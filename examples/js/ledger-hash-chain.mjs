import { measure } from "@fastwsp/fastwsp";
const { Ledger, sha256, firstBreak } = measure.ledger;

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
records[0] = new TextEncoder().encode(new TextDecoder().decode(records[0]).replace("5/8", "3/4"));
console.log("record 0 changed:", check(records));
