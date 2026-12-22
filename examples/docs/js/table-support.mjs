import assert from "node:assert/strict";
import { ground, law } from "@fastwsp/fastwsp";
const { parse } = ground.text;
const { support } = law.table;

const net = parse("arch 1-1 linear\nL1.W[:, :] = [2]");
// each part's points come with a label, as a split gives them; the labels are not read
const [places, reached] = support(net, [[0, 1, 2]], [[[[0], 0], [[0], 0]], [[[2], 0]]]);
const counts = places.map(([, , c]) => c);
assert.deepEqual(counts, [[2, 0], [0, 0], [0, 1]]);
assert.equal(reached, "1/3");
