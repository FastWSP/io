import { ground, make, measure } from "@fastwsp/fastwsp";
const { Budget, Batch } = measure.oracle;
const { Session, replay } = measure.ledger;

function show(d) {
  if (d === null) return "every byte reproduced";
  return d[0] === "end" ? "no end" : `record ${d[0]}, field ${d[1]}`;
}

const t = make.data.fromRule("D5");
const reference = ground.text.render(t.reference);
const hot = ground.text.render(make.fault.plant(t.reference, "hot_unit", { unit: 3 }));
const session = new Session("D5", 20261204, new Budget(2), { batch: new Batch(8) });
console.log("reference:", session.evaluate(reference)[0]);
console.log("hot unit:", session.evaluate(hot)[0]);
console.log("report:", session.report(reference));
const records = session.finish().records;
console.log(records.length, "records, replayed:", show(replay(records)));
console.log("the end cut off:", show(replay(records.slice(0, -1))));
const before = new TextDecoder().decode(records[2]);
const text = before.replace("out.score 3\n1/2\n", "out.score 3\n3/4\n");
records[2] = new TextEncoder().encode(text);
console.log("a score changed:", show(replay(records)));
