import assert from "node:assert/strict";
import { ground, know } from "@fastwsp/fastwsp";
const { parse } = ground.text;
const { general, grade } = know.read;

// No compiler wrote this one: outputs relu(x0 − x1) and relu(x1 − x0).
const net = parse("arch 2-2-2 relu linear\nL1.W[:, :] = [1, -1, -1, 1]\nL1.b[:] = [0, 0]\n" +
                  "L2.W[:, :] = [1, 0, 0, 1]\nL2.b[:] = [0, 0]");
const domain = [0, 1].map(() => [0, 1, 2, 3]);
const reading = general(net, domain, 4);
assert.ok(reading, "a list within the cap");
assert.deepEqual(grade(reading, net, domain), ["1", reading.size]);
assert.equal(reading.decide([1, 3]), 1);
