import assert from "node:assert/strict";
import { ground } from "@fastwsp/fastwsp";

const { Seed } = ground.seed;
// JavaScript reads a stream's draws by name and index; Rust's below(10) on a stream is its own.
const five = () => [0, 1, 2, 3, 4].map((k) => new Seed(7).draw("data.split", k));
assert.deepEqual(five(), five());
// Another name is another stream.
assert.notEqual(new Seed(7).draw("data.split", 0), new Seed(7).draw("oracle.batch", 0));
