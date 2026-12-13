import { ground, law, make } from "@fastwsp/fastwsp";
const { AgreementFold, agreement, majorityFloor } = law.table;

const d5 = make.data.fromRule("D5");
const faulty = make.fault.plant(d5.reference, "output_bias", { row: 1 });
console.log("agreement", agreement(d5.reference, d5.points), agreement(faulty, d5.points));
console.log("majority floor", majorityFloor(d5.points));
// as a fold the caller holds, the points pass through in any number of pieces
const fold = new AgreementFold(faulty);
fold.addAll(d5.points.slice(0, 200));
for (const [x, y] of d5.points.slice(200)) fold.add(x, y);
console.log("as a fold", fold.result(), "of", fold.seen);

const d8 = make.data.fromRule("D8", 20261204);
const bent = ground.edit.apply(d8.reference, "L2.W[0, 3] = -20");
// on a curve's table of values, agreement is the score
console.log("score", agreement(d8.reference, d8.points), agreement(bent, d8.points));
