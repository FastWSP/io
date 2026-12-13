import { know, make } from "@fastwsp/fastwsp";
const { complete, query, verify } = know.bound;

const show = (x) => `[${x.join(", ")}]`;

const t = make.data.fromRule("D5");
const cube = [[0, 7], [0, 7], [0, 7]];
const refuel = [[0, 1, 0], 0];
const cert = complete(t.reference, cube, refuel);
console.log("max refuel:", cert.bound, "at", show(cert.x));
console.log(`tree: ${cert.leaves} leaves, ${cert.branches} branches, ${cert.fixed} fixed`);
console.log("verify:", verify(t.reference, cube, refuel, cert).length, "reasons");
const reasons = verify(t.reference, cube, refuel, { ...cert, bound: 9 });
console.log("forged bound 9:", reasons.length, "reasons, the first:", reasons[0]);
for (const c of [9, 10]) {
  const [answer, value] = query(t.reference, cube, refuel, c);
  console.log(`refuel <= ${c}: ${answer}`, answer === "proven" ? value : show(value));
}
