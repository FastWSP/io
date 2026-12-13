import { law, make } from "@fastwsp/fastwsp";

const d5 = make.data.fromRule("D5");
const copy = law.sym.symmetricCopy(d5.reference, 20261204);
console.log("moved", law.count.editSize(d5.reference, copy), "of", copy.weights().length);
console.log("same function", law.table.sameFunction(d5.reference, copy, d5.domain));
console.log("same canonical form", law.sym.canonical(copy).equals(law.sym.canonical(d5.reference)));
