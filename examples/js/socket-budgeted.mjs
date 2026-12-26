import { ground, make, host, measure } from "@fastwsp/fastwsp";
const { Session } = host.socket;
const { Budget } = measure.oracle;
const { Rational } = ground.num;

const t = make.data.fromRule("D5");
const parts = make.data.split(t, 20261204);
const hot = make.fault.plant(t.reference, "hot_unit", { unit: 3 });
const task = host.task.Task.repair(t, hot, 5, parts);
const edits = [
  "L1.b[3] = 0",
  "L1.W[3, :] *= 0\nL1.b[3] = 0",
  "L1.W[3, :] *= 1/20\nL1.b[3] *= 1/20",
];

const session = new Session("budgeted", task, t, parts, new Budget(5));
const tickets = edits.map((edit) => session.offer(ground.edit.apply(hot, edit)));
const scores = [...tickets].reverse().map((ticket) => session.score(ticket)[0]).reverse();
console.log("aim scores", ...scores);
const left = session.remaining;
const above = (s, b) => Rational.parse(s).compare(Rational.parse(b)) > 0;
const best = scores.reduce((b, s, i) => (above(s, scores[b]) ? i : b), 0);
const out = session.submit(edits[best]);
const [recovery, edit, full] = out.verdict;
console.log(`recovery ${recovery}, edit ${edit}, full ${full}`);
console.log(`calls ${out.calls}, left ${left}`);
