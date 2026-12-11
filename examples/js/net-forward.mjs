import { ground, make } from "@fastwsp/fastwsp";
const { decide, forward } = ground.net;

const d5 = make.data.fromRule("D5");
for (const x of [[3, 1, 1], [1, 1, 1], [3, 0, 1]]) {
  const y = forward(d5.reference, x);
  console.log(...x, "->", ...y, d5.classes[decide(d5.reference, x)]);
}

const tie = ground.text.parse("arch 1-2 linear\nL1.W[:, :] = [1, 1]");
console.log(...forward(tie, [3]), "->", decide(tie, [3]));
