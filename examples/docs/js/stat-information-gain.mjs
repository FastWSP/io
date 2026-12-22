import assert from "node:assert/strict";
import { measure } from "@fastwsp/fastwsp";
const { choose, informationGain } = measure.stat;

// Quinlan (1986), Table 1: 14 Saturday mornings, 9 of class P and 5 of class N, by
// outlook, temperature, humidity and windy, each value's row its (P, N) counts.
const outlook = informationGain([[2, 3], [4, 0], [3, 2]]);
const temperature = informationGain([[2, 2], [4, 2], [3, 1]]);
const humidity = informationGain([[3, 4], [6, 1]]);
const windy = informationGain([[6, 2], [3, 3]]);
// He gives I = 0.940 bits, and gains 0.246, 0.029, 0.151 and 0.048.
assert.ok(Math.abs(outlook.prior.lo - 0.940) < 0.001);
assert.ok(Math.abs(outlook.gain.lo - 0.2467) < 0.0001);
const gains = [outlook, temperature, humidity, windy];
assert.deepEqual([...choose(gains).best], [0]); // outlook
