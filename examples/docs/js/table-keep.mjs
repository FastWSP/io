import assert from "node:assert/strict";
import { make } from "@fastwsp/fastwsp";

// JavaScript names a keep by its text, read where a fold takes it; Rust's Keep is a type of its own.
const keep = (text) => new make.data.ObservedFold([[0, 1]], ["no", "yes"], text).keep;

assert.equal(keep("commonest 3"), "commonest 3");
assert.equal(keep("last 5"), "last 5");
assert.equal(keep("only class 1"), "only class 1");
assert.throws(() => keep("only"), { name: "OutsideDomain" });
