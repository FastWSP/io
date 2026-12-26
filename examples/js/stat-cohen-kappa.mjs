import { measure } from "@fastwsp/fastwsp";
const { InterCoderFold, interCoder } = measure.stat;
const about = (q) => {
  const [n, d = "1"] = q.split("/");
  return (Number(n) / Number(d)).toFixed(4);
};

// Artstein & Poesio (2008), Table 4:
// two coders put the same 100 items into three categories;
// row b, column a counts the items the first coder put in a and the second in b
const table = [[46, 6, 0], [0, 32, 0], [0, 6, 10]];
const fold = new InterCoderFold(3);
table.forEach((row, b) => row.forEach((n, a) => fold.addCount(a, b, n)));
const t = fold.result();
console.log(`${t.items} items, ${t.agreed} agreed: observed ${t.observed}`);
// Cohen: each coder's own distribution, so chance is the product of the two coders' shares
console.log(`by chance, as Cohen expects it: ${t.cohenExpected}`);
const kappa = t.cohenKappa;
console.log(
  `kappa = (observed - expected) / (1 - expected) = ${kappa}, about ${about(kappa)}`,
);

// the same from two lists of labels, one item at a time, in any order and split
const first = table.flatMap((row) => row.flatMap((n, a) => Array(n).fill(a)));
const second = table.flatMap((row, b) => row.flatMap((n) => Array(n).fill(b)));
const [here, there] = [new InterCoderFold(3), new InterCoderFold(3)];
here.addAll(first.slice(0, 40), second.slice(0, 40));
there.addAll(first.slice(40), second.slice(40));
here.merge(there);
const same = here.result().equals(t) && t.equals(interCoder(first, second, 3));
console.log("from the labels, split and merged:", same ? "the same" : "different");
try {
  interCoder([1, 1, 1], [1, 1, 1], 3);
} catch (e) {
  console.log("both coders put every item in one category:", e.name, e.message);
}
