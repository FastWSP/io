import assert from "node:assert/strict";
import { make } from "@fastwsp/fastwsp";

const { fromRule, relabelTwin } = make.data;
const d7 = fromRule("D7");
const twin = relabelTwin(d7);
const [a, b] = [d7.points, twin.points];
const classes = d7.classes.length;
// Every label moves up by one, and the classes are renamed to match.
assert.ok(a.every(([x, y], i) => {
  const [u, v] = b[i];
  return JSON.stringify(x) === JSON.stringify(u) && v === (y + 1) % classes;
}));
assert.equal(twin.classes[1], d7.classes[0]);
