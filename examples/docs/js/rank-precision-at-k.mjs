import assert from "node:assert/strict";
import { measure } from "@fastwsp/fastwsp";
const { precisionAtK } = measure.rank;

// Järvelin & Kekäläinen's (2000) gain vector: 3 of the first 5 are relevant.
const g = [3, 2, 3, 0, 0, 1, 2, 2, 3, 0];
assert.equal(precisionAtK(g, 5), "3/5");
assert.equal(precisionAtK(g, 20), "7/20"); // the missing 10 are not relevant
