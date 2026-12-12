import { ground, make } from "@fastwsp/fastwsp";
const { decide, decideOrAbstain, forward } = ground.net;

const d5 = make.data.fromRule("D5");
for (const x of [[3, 1, 1], [1, 1, 1], [3, 0, 1]]) {
  const y = forward(d5.reference, x);
  const said = [0, 2].map((margin) => {
    const c = decideOrAbstain(d5.reference, x, margin);
    return c === null ? "abstains" : d5.classes[c];
  });
  console.log(...x, "->", ...y, `| margin 0: ${said[0]} | margin 2: ${said[1]}`);
}

const tie = ground.text.parse("arch 1-2 linear\nL1.W[:, :] = [1, 1]");
const c = decideOrAbstain(tie, [3], 0);
console.log(...forward(tie, [3]), "-> decide says", decide(tie, [3]), "| margin 0:", c === null ? "abstains" : c);

try {
  decideOrAbstain(tie, [3], -1);
} catch (e) {
  console.log(e.name, e.message);
}
