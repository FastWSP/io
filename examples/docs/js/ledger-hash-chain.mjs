import assert from "node:assert/strict";
import { measure } from "@fastwsp/fastwsp";
const { firstBreak, Ledger } = measure.ledger;

const ledger = new Ledger();
ledger.append("note", [["text", "first"]]);
ledger.append("note", [["text", "second"]]);
ledger.end();
assert.equal(ledger.records.length, 3);
assert.equal(firstBreak(ledger.records), null);
// Change one byte of the first record, and the second no longer chains to it.
const records = ledger.records.map((r) => Uint8Array.from(r));
const first = new TextEncoder().encode("first");
const at = records[0].findIndex((_, i) => first.every((b, j) => records[0][i + j] === b));
assert.ok(at >= 0, "the text");
records[0][at] = "F".charCodeAt(0);
assert.equal(firstBreak(records), 1);
