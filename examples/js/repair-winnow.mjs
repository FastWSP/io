import { ground, search } from "@fastwsp/fastwsp";
const { decide } = ground.net;
const { render } = ground.text;
const { winnow } = search.repair;

// Littlestone (1988): six yes-or-no features, and a class of 1 or 0;
// the weights start at 1 and only move on a mistake
const features = ["goal", "match", "team", "bread", "oven", "sugar"];
const points = [
  [[0, 0, 0, 1, 1, 1], 0],
  [[1, 1, 0, 0, 0, 0], 1],
  [[1, 0, 1, 0, 0, 0], 1],
  [[0, 1, 1, 0, 0, 0], 1],
  [[0, 0, 0, 1, 1, 0], 0],
  [[0, 0, 0, 1, 0, 1], 0],
  [[1, 0, 0, 0, 0, 1], 1],
  [[0, 0, 1, 0, 1, 0], 1],
];
for (const variant of ["eliminate", "demote"]) {
  // alpha 2: a missed 1 doubles each weight it holds;
  // a false 1 sets them to 0, or halves them; theta 2
  const run = winnow(points, 2, 2, variant, 10);
  const converged = run.converged ? "yes" : "no";
  console.log(
    `${variant}: ${run.mistakes.length} mistakes, ` +
      `converged ${converged} after ${run.passes} passes`,
  );
  console.log(render(run.network));
  const asks = [
    ["goal sugar", [1, 0, 0, 0, 0, 1]],
    ["bread oven", [0, 0, 0, 1, 1, 0]],
    ["match oven sugar", [0, 1, 0, 0, 1, 1]],
  ];
  const said = asks.map(([name, x]) => `'${name}' is class ${decide(run.network, x)}`);
  console.log("  " + said.join(" | "));
}
