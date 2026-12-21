import assert from "node:assert/strict";
import { make } from "@fastwsp/fastwsp";

const { fromRule, Table } = make.data;
const d7 = fromRule("D7");
const bytes = d7.bytes();
assert.equal(new TextDecoder().decode(bytes.slice(0, 15)), "record 5\ntable\n");
assert.equal(Table.read(bytes).digest(), d7.digest()); // read back, the same table
assert.equal(d7.digest().length, 64);
