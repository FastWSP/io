import { measure } from "@fastwsp/fastwsp";
const { Claim, Ledger, verifyClaim } = measure.ledger;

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
const bytes = (text) => new TextEncoder().encode(text);

// the village show's weigh-in: an entry's claim is a line of text, its certificate the
// scale's ticket; the steward checked it apart, and only the verdict is handed in
const scale = "the steward's scale";
const claim = bytes("marrow, entry 7: 4.2 kg");
const ticket = bytes("scale 2 at 10:40: 4.21 kg");
const marrow = new Claim(claim, ticket, scale, "holds", []);
console.log(`the marrow: ${marrow.verdict}, ${marrow.reasons.length} reasons`);
// the record keeps each one's SHA-256 and length, not its bytes
const kept = (digest, n) => `${digest.slice(0, 16)}, ${n} bytes`;
console.log(`  claim ${kept(marrow.claim, marrow.claimBytes)}`);
console.log(`  ticket ${kept(marrow.certificate, marrow.certificateBytes)}`);
const record = marrow.bytes();
const shape = `${marrow.kind}, ${marrow.fields().length} fields, ${record.length} bytes`;
console.log(`  record: ${shape}, digest ${marrow.digest().slice(0, 16)}`);
// so a ticket of a million bytes makes the record longer only by the digits of its length
const long = new Claim(claim, new Uint8Array(1000000), scale, "holds", []);
console.log(`  with a ticket of 1000000 bytes: ${long.bytes().length} bytes`);

// the three other verdicts, none folded into another: refused with its reasons,
// unevaluated with the words of the refusal the checker met, and nothing, with no reason
const onion = new Claim(
  bytes("onion, entry 3: the heaviest of its class"), bytes("entries 1 to 5 weighed"),
  scale, "refused", ["entry 5 is heavier: 1.31 kg, not 1.27 kg"],
);
const pumpkin = new Claim(
  bytes("pumpkin, entry 9: 31 kg"), bytes(""),
  scale, "unevaluated", ["OutsideDomain: a weight is not defined here: above 30 kg"],
);
const leeks = new Claim(
  bytes("leeks: the longest of the class"), bytes(""), scale, "nothing", [],
);
for (const [name, c] of [["onion", onion], ["pumpkin", pumpkin], ["leeks", leeks]]) {
  console.log(`the ${name}: ${c.verdict}${c.reasons.length ? `: ${c.reasons[0]}` : ""}`);
}

// each record chains like any other, by its kind and its fields; with the marrow's alone
// the ledger's head is the record's own digest
const ledger = new Ledger();
for (const c of [marrow, onion, pumpkin, leeks]) ledger.append(c.kind, c.fields());
console.log(`the show's ledger: ${ledger.length} records, head ${ledger.head.slice(0, 16)}`);
const alone = new Ledger();
alone.append(marrow.kind, marrow.fields());
const same = alone.head === marrow.digest();
console.log(`  the marrow's alone: head is its digest: ${same}`);

// checking the check: the record against the bytes brought again, the checker's name,
// the verdict and the reasons; swap two digits of the ticket and it no longer holds
const again = verifyClaim(record, claim, ticket, scale, "holds", []);
console.log(`the marrow's record: ${verdict(again)}`);
const swapped = bytes("scale 2 at 10:40: 4.12 kg");
const other = verifyClaim(record, claim, swapped, scale, "holds", []);
console.log(`  against a ticket with two digits swapped: ${verdict(other)}`);
const refused = verifyClaim(record, claim, ticket, scale, "refused", ["too light"]);
console.log(`  read as refused: ${verdict(refused)}`);

// refused: holds with a reason, a checker with no name, and a word that is no verdict
const close = refusal(() => new Claim(claim, ticket, scale, "holds", ["close"]));
console.log(`holds with a reason: ${close}`);
console.log(`no checker: ${refusal(() => new Claim(claim, ticket, "", "holds", []))}`);
console.log(`"maybe": ${refusal(() => new Claim(claim, ticket, scale, "maybe", []))}`);
