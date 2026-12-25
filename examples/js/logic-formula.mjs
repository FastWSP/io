import { ground } from "@fastwsp/fastwsp";
const { canonical, clauses, digest, rows, value } = ground.logic;
const { feasible } = ground.lp;
const { Rational } = ground.num;

// a school trip's rules, written loosely by hand: a whole number of pupils, a real cost
// and whether a coach is hired, then four claims, each a name and a formula over them
const loose = [
  "whole pupils", "real cost", "statement coach", "",
  "size:pupils<=40", "floor: 30 <= pupils", "budget: coach implies cost<300",
  "price: cost = 10 pupils+50",
].join("\n") + "\n";
const [names, numbers] = [["size", "floor", "budget", "price"], ["pupils", "cost"]];
// the text read and written again in its one form, one space between tokens
const text = canonical(loose);
console.log("the rules in their one form:");
for (const line of text.trimEnd().split("\n")) console.log(`  ${line}`);
// the digest is of that form, so the loose text has the same one
const mark = digest(text);
const same = digest(loose) === mark;
console.log(`digest ${mark.slice(0, 16)}, the loose text's the same: ${same}`);

// each claim answered at a full assignment: the coach, then the pupils and the cost
for (const coach of [true, false]) {
  const answers = value(text, [coach], [30, 350]);
  const told = names.map((n, i) => `${n} ${answers[i]}`).join(", ");
  console.log(`coach ${coach}, 30 pupils at 350: ${told}`);
}

// a base row written with the numbers' names, a coefficient of 1 left out
const written = (a, b, strict) => {
  let terms = "";
  for (const [i, t] of a.entries()) {
    if (t === "0") continue;
    const size = t.replace(/^-/, "");
    const term = size === "1" ? numbers[i] : `${size} ${numbers[i]}`;
    if (t.startsWith("-")) terms += terms ? ` - ${term}` : `-${term}`;
    else terms += terms ? ` + ${term}` : term;
  }
  return `${terms} ${strict ? "<" : "<="} ${b}`;
};

// the normal form: the statements are variables from 1, then each comparison's base row,
// a · x <= b or a · x < b, then one variable for each joined part
const [statements, base, definitions, found, tops] = clauses(text);
const last = statements + base.length;
console.log(`${base.length} base rows, variables ${statements + 1} to ${last}:`);
for (const [i, [a, b, strict]] of base.entries()) {
  console.log(`  ${statements + 1 + i}: ${written(a, b, strict)}`);
}
// a claim's literal is true exactly when the claim is: a not turns its sign, so floor is
// not pupils < 30, and a joined part takes a definition, given both ways by its clauses
const [count, literals] = [found.length, tops.join(" ")];
console.log(`${definitions} definitions, ${count} clauses; the claims' literals ${literals}`);
for (const [i, top] of tops.entries()) {
  if (Math.abs(top) > last) {
    const mine = found.filter((c) => c.includes(top) || c.includes(-top));
    const shown = mine.map((c) => `[${c.join(" ")}]`).join(" ");
    console.log(`  ${names[i]}, ${top}: ${shown}`);
  }
}

// with the coach, budget asks its row 4 to hold; the literals of size and floor, that row
// and price's two, read off the clauses, give the rows a linear program decides
for (const [coach, chosen] of [[true, [2, -3, 4, 5, -6]], [false, [2, -3, 5, -6]]]) {
  const [picked, strict] = rows(text, chosen);
  const answer = feasible(picked, strict);
  if (answer[0] === "point") {
    const [pupils, cost] = answer[1];
    console.log(`coach ${coach}: a point, ${pupils} pupils at ${cost}`);
  } else {
    const y = answer[1];
    // the rows times y, added: the left sides cancel and the right sides add to t
    let t = new Rational(0, 1);
    for (const [r, v] of y.entries()) {
      const yr = Rational.parse(v), term = yr.mul(picked[r][1]), sum = t.add(term);
      for (const q of [t, yr, term]) q.free();
      t = sum;
    }
    const shown = y.join(", ");
    console.log(`coach ${coach}: none, y = (${shown}), so 0 <= ${t}`);
    t.free();
  }
}

// one unreadable line refuses the whole text, and each is named with its number: a
// declaration after a claim does not read, so cost is not declared where price uses it
const bad = "whole pupils\nsize: pupils <= forty\nreal cost\nprice: cost = 10 pupils\n";
try {
  canonical(bad);
} catch (e) {
  console.log("a text with a word for a number:");
  for (const [line, reason] of e.errors) console.log(`  line ${line}: ${reason}`);
}
