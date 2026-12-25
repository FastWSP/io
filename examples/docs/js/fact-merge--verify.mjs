import assert from "node:assert/strict";
import { ground } from "@fastwsp/fastwsp";
const { Names } = ground.scan;
const { Store, verify } = ground.fact;

const bytes = (text) => new TextEncoder().encode(text);
const fact = (subject, relation, value, denied, source, sureness) =>
  ({ subject, relation, kind: "name", value, denied, source, sureness });
const names = new Names(["he", "hers", "his", "she"].map(bytes), 100);
const store = new Store(names, [], 10);
store.insert(fact(0, 1, 2, false, 3, 1));
store.insert(fact(0, 1, 2, true, 2, "3/4"));
const all = store.findings("denied", 0, 10);
assert.deepEqual(verify(store, "denied", all, 1), []);
assert.throws(() => verify(store, "denied", all, 0));
assert.deepEqual(verify(store, "denied", [], 1), [
  "the store holds 1 findings of this kind, and 0 were given",
]);
for (const value of [store, names]) value.free();
