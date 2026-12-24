import assert from "node:assert/strict";
import { law } from "@fastwsp/fastwsp";
const { editShare } = law.count;

assert.equal(editShare(1, 57), "1/57");
