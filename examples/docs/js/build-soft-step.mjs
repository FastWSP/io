import assert from "node:assert/strict";
import { ground, make } from "@fastwsp/fastwsp";

const { forward } = ground.net;
const s = make.build.softStep(0, 4);
const y = forward(s, [1], "float");
// 1 − tanh(4) lies between e^−8 and 2 e^−8.
assert.ok(1 - y[0] > Math.exp(-8) && 1 - y[0] < 2 * Math.exp(-8));
assert.throws(() => forward(s, [1], "exact"), { name: "InexactRefused" }); // exact mode refuses tanh
