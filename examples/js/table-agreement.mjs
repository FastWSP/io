import { law, make } from "@fastwsp/fastwsp";
const { AgreementFold } = law.table;

// law.table.agreement is not in the npm package; its fold is, and over the same points
// it is the same share
const d5 = make.data.fromRule("D5");
const faulty = make.fault.plant(d5.reference, "output_bias", { row: 1 });
const share = (net) => {
  const fold = new AgreementFold(net);
  fold.addAll(d5.points);
  return fold.result();
};
console.log("agreement", share(d5.reference), share(faulty));

// as a fold the caller holds, the points pass through in any number of pieces
const fold = new AgreementFold(faulty);
fold.addAll(d5.points.slice(0, 200));
for (const [x, y] of d5.points.slice(200)) fold.add(x, y);
console.log("as a fold", fold.result(), "of", fold.seen);
