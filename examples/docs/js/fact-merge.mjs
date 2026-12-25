import assert from "node:assert/strict";
import { ground } from "@fastwsp/fastwsp";
const { Names } = ground.scan;
const { Store, merge } = ground.fact;

const bytes = (text) => new TextEncoder().encode(text);
const fact = (subject, relation, value, denied, source, sureness) =>
  ({ subject, relation, kind: "name", value, denied, source, sureness });
const names = new Names(["he", "hers", "his", "she"].map(bytes), 100);
const [a, b] = [new Store(names, [1], 10), new Store(names, [], 10)];
a.insert(fact(0, 1, 2, false, 3, 1));
b.insert(fact(0, 1, 2, true, 2, "3/4"));
const both = merge(a, b), turned = merge(b, a), twice = merge(a, a);
assert.equal(both.digest(), turned.digest());
assert.deepEqual([both.len(), [...both.single()]], [2, [1]]);
assert.deepEqual([a.count("denied"), both.count("denied")], [0, 1]);
assert.ok(twice.equals(a));
for (const value of [a, b, both, turned, twice, names]) value.free();
