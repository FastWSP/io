import assert from "node:assert/strict";
import { measure } from "@fastwsp/fastwsp";
const { exposure, verifyExposure } = measure.ledger;

const bytes = (text) => new TextEncoder().encode(text);
const calls = ["a", "b", "a", "c"].map(bytes);
const differ = ["a", "z"].map(bytes);
const e = exposure(calls, differ);
assert.deepEqual([e.counts, e.exposed, e.met], [[2, 0], 2, 1]);
assert.deepEqual([e.sight, e.share], ["exposed", "1/2"]);
assert.deepEqual(verifyExposure(calls, differ, e), []);
e.free();
