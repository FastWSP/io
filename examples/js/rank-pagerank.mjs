import { ground, measure } from "@fastwsp/fastwsp";
const { Rows } = ground.graph;
const { pagerank } = measure.rank;
const shown = (groups) => `[${groups.map((g) => `[${g.join(", ")}]`).join(", ")}]`;

// Five pages and their links: page 0 links to page 1 twice, and the two count twice;
// page 4 links nowhere
const links = [[0, 1, 1], [0, 2, 1], [0, 1, 1], [1, 2, 1], [2, 0, 1], [3, 0, 3], [3, 2, 1]];
const column = (k) => links.map((l) => l[k]);
const rows = new Rows(5, column(0), column(1), column(2));
// PageRank personalised to page 0, d = 17/20:
// iterated in doubles until the order of the top 5 is proved
const pr = pagerank(rows, [[0, "1"]], "17/20", 5, 1000);
console.log(
  `after ${pr.steps} steps each estimate is proved within ` +
    `${pr.radius.toExponential(2)} of the true PageRank`,
);
pr.estimates.forEach((e, v) => console.log(`page ${v}: about ${e.toFixed(6)}`));
// pages 3 and 4, which nothing from page 0 reaches, tie exactly: one group, never split
const decided = pr.decided ? "yes" : "no, a tie is given whole";
console.log(`the top 5 in order: ${shown(pr.groups)}; every place decided: ${decided}`);
