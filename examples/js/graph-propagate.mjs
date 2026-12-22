import { ground } from "@fastwsp/fastwsp";
const { Rows, propagate } = ground.graph;
const shown = (groups) => `[${groups.map((g) => `[${g.join(", ")}]`).join(", ")}]`;

// Five pages and their links: page 0 links to page 1 twice, and the two count twice; page 4 links nowhere
const links = [[0, 1, 1], [0, 2, 1], [0, 1, 1], [1, 2, 1], [2, 0, 1], [3, 0, 3], [3, 2, 1]];
const rows = new Rows(5, links.map((l) => l[0]), links.map((l) => l[1]), links.map((l) => l[2]));
// 40 steps of x = d·x·P + (1 − d)·v from page 0, restarting there, d = 17/20, in integers at 2^62
const p = propagate(rows, [[0, "1"]], "17/20", 40);
console.log(`every floor counted: each true value lies in [lower, lower + ${p.scaledSlack}], in units of 2^-62`);
[...p.scaled].forEach((s, v) => console.log(`page ${v}: lower ${s}, about ${(Number(s) / 2 ** 62).toFixed(6)}`));
console.log(`the top 5, as groups the intervals do not separate: ${shown(p.top(5))}`);
