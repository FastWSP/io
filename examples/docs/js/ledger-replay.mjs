import assert from "node:assert/strict";
import { ground, make, measure } from "@fastwsp/fastwsp";
const { render } = ground.text;
const { fromRule } = make.data;
const { replay, Session } = measure.ledger;
const { Budget } = measure.oracle;

const answer = render(fromRule("D7").reference);
const session = new Session("D7", 1, new Budget(2));
assert.equal(session.evaluate(answer)[0], "1");
session.evaluate("not a network");
const ledger = session.finish();
// From the seed, the task, the settings and the answers, every byte is derived again.
assert.equal(replay(ledger.records), null);
const cut = ledger.records.slice(0, -1);
assert.deepEqual(replay(cut), ["end", null]);
