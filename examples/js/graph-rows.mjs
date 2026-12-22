import { ground } from "@fastwsp/fastwsp";
const { Rows } = ground.graph;

// Five pages and their links: page 0 links to page 1 twice, and the two count twice; page 4 links nowhere
const links = [[0, 1, 1], [0, 2, 1], [0, 1, 1], [1, 2, 1], [2, 0, 1], [3, 0, 3], [3, 2, 1]];
const rows = new Rows(5, links.map((l) => l[0]), links.map((l) => l[1]), links.map((l) => l[2]));
console.log(`${rows.nodes} pages, ${rows.edges} links once repeats are added`);
for (let u = 0; u < rows.nodes; u++) {
  const [to] = rows.row(u);
  const shares = [...to].map((v) => `${v} gets ${rows.share(u, v)}`).join(", "); // each an exact share of the row
  console.log(`page ${u}, links out: ${rows.total(u)}${shares ? `; ${shares}` : ""}`);
}
