import { make } from "@fastwsp/fastwsp";
const { Observed, Split, Table, fromPoints, fromRule, split } = make.data;

const text = (bytes) => new TextDecoder().decode(bytes);
const same = (a, b) => a.length === b.length && a.every((x, i) => x === b[i]);

const d5 = fromRule("D5");
const b = d5.bytes();
console.log(text(b).split("\n").slice(0, 8).join("\n"));
console.log(`D5: ${b.length} bytes, sha256 ${d5.digest()}`);
console.log("read back, the same bytes:", same(Table.read(b).bytes(), b) ? "yes" : "no");

const s = split(d5, 20261204);
const sb = s.bytes();
const again = same(Split.read(sb).bytes(), sb) ? "yes" : "no";
console.log(`its split: ${sb.length} bytes, read back the same: ${again}`);

const points = [[[0], 0], [[0], 1], [[0], 0], [[1], 1], [[1], 1], [[3], 0]];
const o = fromPoints([[0, 1, 2, 3]], ["no", "yes"], points);
const r = Observed.read(o.bytes(["hour"]));
const [before, after] = [o.table.features.join(", "), r.table.features.join(", ")];
console.log(`an observed table, named on the way out: ${before} -> ${after}, ceiling ${r.ceiling}`);

try {
  Table.read(new TextEncoder().encode(text(b).replace("answers 5\nclass", "answers 5\nvalue")));
} catch (e) {
  console.log("answers value for class:", e.name, e.message);
}
