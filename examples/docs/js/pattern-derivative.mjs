import assert from "node:assert/strict";
import { ground } from "@fastwsp/fastwsp";
const { Automaton, Pattern } = ground.pattern;

const bytes = (text) => new TextEncoder().encode(text);
const [a, b] = [Pattern.symbols([[97, 97]]), Pattern.symbols([[98, 98]])];
const p = Pattern.seq([a, b]).star();
assert.equal(p.text(), "pattern\nclass 97-97\nclass 98-98\nseq 2\nstar\n");
assert.equal(p.digest(), "f6aa237de023bb6f013250fe2ff5123db1ca6ac3e57a6570ac721549225f3bd3");
const machine = Automaton.compile(p, 3);
assert.ok(machine.matches(bytes("abab")) && !machine.matches(bytes("aba")));
for (const value of [a, b, p, machine]) value.free();
