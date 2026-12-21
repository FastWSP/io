import assert from "node:assert/strict";
import { ground } from "@fastwsp/fastwsp";

const { length, parse, render } = ground.text;
const net = parse("arch 2-1 linear\nL1.W[:, :] = [1/2, -3]\nL1.b[:] = [0]");
const text = render(net, "dense", null);
assert.equal(length(net, "dense", null), [...text].length);
