import { ground, law, make } from "@fastwsp/fastwsp";
const { decide } = ground.net;
const { AgreementFold } = law.table;
const { ObservedFold } = make.data;

const refused = (make) => {
  try {
    make();
  } catch (e) {
    return `${e.name} ${e.message}`;
  }
};

// what a fold keeps is declared when it is made, and it counts every item it saw
const d5 = make.data.fromRule("D5");
const faulty = make.fault.plant(d5.reference, "output_bias", { row: 1 });
for (const keep of ["all", "only outcome wrong", "only class 1"]) {
  const fold = new AgreementFold(faulty, "exact", keep);
  fold.addAll(d5.points);
  console.log(`${keep}: kept ${fold.kept} of ${fold.seen}, decided right ${fold.result()}`);
}

// the k commonest (Misra & Gries): a count seen more than seen / (k + 1) times still holds a place
const [classes, domain] = [["no", "yes"], [[0, 1, 2, 3]]];
const stream = Array.from({ length: 30 }, (_, i) => (i % 3 ? [[0], 1] : [[i % 4], 0]));
for (const keep of ["all", "commonest 2"]) {
  const fold = new ObservedFold(domain, classes, keep);
  fold.addAll(stream, "aim");
  const r = fold.result();
  const answers = [0, 1, 2, 3].map((v) => `${v} ${classes[decide(r.reference, [v])]}`);
  const kept = `kept ${fold.kept} of ${fold.seen}`;
  console.log(`${keep}: ${kept}, ceiling ${r.ceiling}, slack ${r.slack};`, answers.join(", "));
}

// a fold takes only the policies that mean something for its items
console.log(refused(() => new AgreementFold(faulty, "exact", "last 3")));
console.log(refused(() => new ObservedFold(domain, classes, "only outcome right")));
console.log(refused(() => new ObservedFold(domain, classes, "only role report")));
