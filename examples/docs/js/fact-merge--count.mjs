import assert from "node:assert/strict";
import { ground } from "@fastwsp/fastwsp";
const { Names } = ground.scan;
const { Store } = ground.fact;

const bytes = (text) => new TextEncoder().encode(text);
const fact = (subject, relation, value, denied, source, sureness) =>
  ({ subject, relation, kind: "name", value, denied, source, sureness });
const names = new Names(["he", "hers", "his", "she"].map(bytes), 100);
const store = new Store(names, [1], 10);
store.insert(fact(0, 1, 2, false, 3, 1));
store.insert(fact(0, 1, 3, false, 3, "1/2"));
store.insert(fact(0, 1, 2, true, 2, "3/4"));
store.insert(fact(0, 1, 2, false, 2, 1));
assert.equal(store.count("agrees"), 1);
assert.equal(store.count("denied"), 2);
assert.equal(store.count("two_values"), 2);
for (const value of [store, names]) value.free();
