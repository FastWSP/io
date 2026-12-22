import assert from "node:assert/strict";
import { law } from "@fastwsp/fastwsp";
const { params } = law.count;

assert.equal(params([500, 32, 32, 5]), "17253");
