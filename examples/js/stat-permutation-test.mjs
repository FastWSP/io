import { measure } from "@fastwsp/fastwsp";
const { Permutations } = measure.stat;

// eight plants in one bed: the first four had the new feed, the last four the old
const growth = [21, 24, 26, 28, 16, 18, 20, 23];
const statistic = (order) => order.slice(0, 4).reduce((s, u) => s + growth[u], 0); // the growth in the first four places
const observed = statistic([0, 1, 2, 3, 4, 5, 6, 7]);

// 8! - 1 = 40,319 arrangements besides the data's own: few enough to deal every one
const every = new Permutations([8], 50000, 20261220, "stat.example");
const values = Array.from({ length: every.count }, (_, k) => statistic(every.arrangement(k)));
let p = every.pValue(observed, values);
console.log(`observed ${observed}; ${every.count} arrangements, exhaustive: ${every.exhaustive ? "yes" : "no"}`);
console.log(`${p.extreme} as large or larger: p = ${p.p}, exact: ${p.exact ? "yes" : "no"}`);

// 999 drawn from a seed instead, each dealt on its own: a little above the exact p, and never 0
const drawn = new Permutations([8], 999, 20261220, "stat.example");
p = drawn.pValue(observed, Array.from({ length: drawn.count }, (_, k) => statistic(drawn.arrangement(k))));
console.log(`999 drawn: ${p.extreme} as large or larger, p = ${p.p}, exact: ${p.exact ? "yes" : "no"}`);
console.log("arrangement 0 of the draw:", `[${drawn.arrangement(0).join(", ")}]`);
