import assert from "node:assert/strict";
import { ground } from "@fastwsp/fastwsp";
const { Names } = ground.scan;
const { Store } = ground.fact;

const bytes = (text) => new TextEncoder().encode(text);
const fact = (subject, relation, value, denied, source, sureness) =>
  ({ subject, relation, kind: "name", value, denied, source, sureness });
const names = new Names(["he", "hers", "his", "she"].map(bytes), 100);
const store = new Store(names, [], 10);
const said = fact(0, 1, 2, false, 3, "1");
const denied = fact(0, 1, 2, true, 2, "3/4");
store.insert(denied);
store.insert(said);
const page = store.findings("denied", 0, 10);
assert.deepEqual(page, [{ found: "denied", first: said, second: denied }]);
assert.deepEqual(store.findings("denied", 1, 10), []);
assert.throws(() => store.findings("denied", 0, 65536 + 1));
for (const value of [store, names]) value.free();
