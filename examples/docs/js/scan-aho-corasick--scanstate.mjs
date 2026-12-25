import assert from "node:assert/strict";
import { ground } from "@fastwsp/fastwsp";
const { Matcher, Names } = ground.scan;

const bytes = (text) => new TextEncoder().encode(text);
const matcher = new Matcher(new Names([bytes("he")], 100), bytes(""));
const state = matcher.start();
matcher.push(state, bytes("the"), 10);
assert.equal(state.position(), 3);
