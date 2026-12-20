import { measure } from "@fastwsp/fastwsp";
const { TwoWayFold, twoWay } = measure.stat;
const about = (q) => { const [n, d = "1"] = q.split("/"); return (Number(n) / Number(d)).toFixed(3); };

// one score for each seed (row) under each of three arms (column), Fisher's (1925, §42) layout
const table = [[12, 15, 9], [14, 18, 10], [11, 16, 8], [13, 17, 12]];
const t = twoWay(table);
console.log(`${t.rows} rows by ${t.columns} columns`);
for (const [part, ss, df, ms] of [["columns", t.ssColumns, t.dfColumns, t.msColumns], ["rows", t.ssRows, t.dfRows, t.msRows],
                                  ["remainder", t.ssRemainder, t.dfRemainder, t.msRemainder]]) {
  console.log(`  ${part.padEnd(9)} sum of squares ${ss}, ${df} degrees of freedom, mean square ${ms}`);
}
console.log(`  total     sum of squares ${t.ssTotal}, ${t.dfTotal} degrees of freedom`);
console.log(`the arms against the remainder: ${t.fColumns}, about ${about(t.fColumns)}; the seeds: ${t.fRows}`);

// a row at a time, in any order, split and merged: one sum a column is all it keeps
const [a, b] = [new TwoWayFold(3), new TwoWayFold(3)];
for (const row of table.slice(0, 1)) a.addRow(row);
for (const row of table.slice(1).reverse()) b.addRow(row);
a.merge(b);
console.log("as a fold, split and merged:", a.result().equals(t) ? "the same" : "different");
