import assert from "node:assert/strict";
import { ground } from "@fastwsp/fastwsp";
const { Names } = ground.scan;
const { Store } = ground.fact;

const bytes = (text) => new TextEncoder().encode(text);
const fact = (subject, relation, value, denied, source, sureness) =>
  ({ subject, relation, kind: "name", value, denied, source, sureness });
const names = new Names(["he", "hers", "his", "she"].map(bytes), 100);
const said = fact(0, 1, 2, false, 3, 1);
const other = fact(0, 1, 3, false, 3, "1/2");
const [one, two] = [new Store(names, [1], 10), new Store(names, [1], 99)];
one.insert(said);
one.insert(other);
two.insert(other);
two.insert(said);
assert.ok(one.equals(two));
assert.equal(one.digest(), two.digest());
for (const value of [one, two, names]) value.free();
