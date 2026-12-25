import assert from "node:assert/strict";
import { ground } from "@fastwsp/fastwsp";
const { Automaton, Pattern } = ground.pattern;

const bytes = (text) => new TextEncoder().encode(text);
const a = Pattern.symbols([[97, 97]]);
const p = Pattern.seq([a.star(), Pattern.symbols([[98, 98]])]);
const machine = Automaton.compile(p, 3);
assert.deepEqual([machine.states, machine.cuts], [3, [0, 97, 98, 99]]);
assert.deepEqual(machine.spans(bytes("xaab ab"), 100), [[1, 4], [5, 7]]);
for (const value of [a, p, machine]) value.free();
