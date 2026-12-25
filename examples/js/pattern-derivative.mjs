import { ground } from "@fastwsp/fastwsp";
const { Pattern, Automaton, simulate, checkSpans } = ground.pattern;

// what a refusal says, or that the thing was accepted
const refusal = (run) => {
  try {
    run();
    return "accepted";
  } catch (e) {
    return `${e.name}: ${e.message}`;
  }
};
// what a checker says: that it holds, or its first reason
const verdict = (reasons) => (reasons.length ? `fails: ${reasons[0]}` : "holds");

// a bakery's day as a log, one letter an event: l the oven lit, b a batch of bread out,
// x the oven out; a text is its symbols, here the bytes of the log
const bytes = (log) => new TextEncoder().encode(log);
const one = (c) => Pattern.symbols([[c.charCodeAt(0), c.charCodeAt(0)]]);
const any = Pattern.nothing().complement();
// the rule, (IxIbI)′ in the paper's notation with I for anything: no batch comes out once
// the oven is out
const rule = Pattern.seq([any, one("x"), any, one("b"), any]).complement();
const day = Automaton.compile(rule, 16);
console.log(`the rule: ${rule.nodes} nodes, ${day.states} states, ${day.cuts.length} letters`);
// the automaton's own lines: the letters' first symbols, then each state, whether it
// accepts, whether it can still reach one that does, and its next state by each letter
for (const line of day.text().trimEnd().split("\n").slice(3)) console.log(`  ${line}`);
for (const log of ["lbbbx", "lbbxlb", "lbxx"]) {
  const at = day.deadAt(bytes(log));
  const kept = day.matches(bytes(log)) ? "kept" : "broken";
  console.log(`  ${log}: ${kept}, ${at === undefined ? "never dead" : `dead after ${at}`}`);
}

// the derivative by a symbol is the pattern of what may follow it: after an x, a b breaks
// the rule and an l does not
const afterX = rule.derivative(120);
const then = (c) => afterX.derivative(c.charCodeAt(0)).nullable;
const follows = `then b: ${then("b")}, then l: ${then("l")}`;
console.log(`after x: ${afterX.kind}, ${afterX.nodes} nodes; ${follows}`);
// the second matcher takes no derivative and must agree: the rule matches x and then a
// text exactly where what may follow an x matches that text
for (const rest of ["lb", "ll"]) {
  const whole = simulate(rule, bytes(`x${rest}`));
  console.log(`  x${rest}: ${whole}, ${rest} after x: ${simulate(afterX, bytes(rest))}`);
}
// one normal form: the rule with itself, and the rule's double negation, are the rule
const again = Pattern.both([rule, rule.complement().complement()]);
const same = again.digest() === rule.digest();
console.log(`it and its double negation: the rule itself: ${same}`);

// to find: the runs of batches, leftmost and longest, in a week's logs on one line
const run = Pattern.seq([one("b"), one("b").star()]);
const find = Automaton.compile(run, 16);
const week = bytes("lbbx lbx lbbbx");
const spans = find.spans(week, 1000);
console.log(`runs of b: ${spans.map(([s, e]) => `${s}..${e}`).join(", ")}`);
// the checker reads the pattern, not the automaton: the true list holds, a run cut short
// is found
console.log(`  the runs: ${verdict(checkSpans(run, week, spans))}`);
const short = [[1, 2], ...spans.slice(1)];
console.log(`  a run cut short: ${verdict(checkSpans(run, week, short))}`);

// a pattern's bytes are its text, and read back it is the same value; a text not in the
// normal form is refused
console.log(`b b*: ${run.text().trimEnd().split("\n").join("; ")}`);
const back = Pattern.read(run.text());
const read = back.digest() === run.digest();
console.log(`  ${run.bytes().length} bytes, read back the same: ${read}`);
const unsorted = "pattern\nclass 98-98\nclass 120-120\nalt 2\n";
console.log(`  unsorted: ${refusal(() => Pattern.read(unsorted))}`);
const digest = day.digest().slice(0, 16);
console.log(`the rule's automaton: ${day.bytes().length} bytes, digest ${digest}`);

// refused: a budget below the rule's states, and a range that runs backwards
console.log(`2 states: ${refusal(() => Automaton.compile(rule, 2))}`);
console.log(`z to a: ${refusal(() => Pattern.symbols([[122, 97]]))}`);
for (const value of [any, rule, day, afterX, again, run, find, back]) value.free();
