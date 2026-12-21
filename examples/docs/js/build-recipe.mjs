import assert from "node:assert/strict";
import { law, make } from "@fastwsp/fastwsp";

const { realize, Recipe } = make.build;
const recipe = new Recipe("parity(8)");
const net = realize(recipe);
// 9 characters of recipe for 81 parameters.
assert.equal(recipe.length, 9);
assert.equal(law.count.params(net.widths), "81"); // a count, as exact text: it may pass 2⁵³
assert.deepEqual(realize(new Recipe("then(conj(2), neg())")).widths, [2, 1, 1, 1]);
