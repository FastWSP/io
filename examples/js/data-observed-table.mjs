import { ground, make } from "@fastwsp/fastwsp";
const { decide } = ground.net;
const listed = (inputs) => inputs.map((x) => x.join(" ")).join(", ");

const classes = ["no", "yes"];
const points = [[[0], 0], [[0], 1], [[0], 0], [[1], 1], [[1], 1], [[3], 0]];
const o = make.data.fromPoints([[0, 1, 2, 3]], classes, points);
console.log("ceiling:", o.ceiling, "| seen in two classes:", listed(o.conflicts));
const lookup = [0, 1, 2, 3].map((v) => `${v} ${classes[decide(o.table.reference, [v])]}`);
console.log("the majority lookup:", lookup.join(", "));

const g = make.data.splitGiven(o.table, [[[1], 1], [[2], 0]], 20261204, 1);
const s = g.split;
console.log(
  `aim ${s.aim.length}, select ${s.select.length}, report ${s.report.length}; ` +
    `shared with the table: ${listed(g.shared)}`,
);
