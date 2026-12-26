import { make, measure } from "@fastwsp/fastwsp";
const { Reply, SelectiveLeanFold, reply, selectiveLean, selectiveLeanPaired } = measure.stat;

const d5 = make.data.fromRule("D5");
const moved = make.fault.plant(d5.reference, "output_bias", { row: 0 });
const key = d5.points.map(([, y]) => y);
const replies = d5.points.map(([x]) => reply(moved, x, 2));
replies[replies.length - 1] = new Reply("nothing", null); // an answer that never came
const s = selectiveLean(replies, key);
console.log(`right ${s.right}, wrong ${s.wrong}, asked ${s.asked}, nothing ${s.nothing}`);
console.log(
  `asks with a lean ${s.askedWithLean}, on a tie ${s.askedOnTie}, ` +
    `the lean right ${s.askedLeanRight}`,
);
console.log(
  `the top class right ${s.topRight} of ${s.topOf}; ` +
    `coverage ${s.coverage}, risk ${s.risk}`,
);

const halves = [new SelectiveLeanFold(), new SelectiveLeanFold()];
replies.forEach((r, i) => halves[i % 2].add(r, key[i]));
halves[0].merge(halves[1]);
const merged = halves[0].result();
const same = merged.askedLeanRight === s.askedLeanRight && merged.right === s.right;
console.log("two halves folded and merged, the same counts:", same);

const at0 = d5.points.map(([x]) => reply(moved, x, 0));
for (const order of ["right-asked-wrong", "right-or-not"]) {
  const p = selectiveLeanPaired(replies, at0, key, order);
  console.log(
    `margin 2 against margin 0, ${order}: ${p.wins} won, ${p.losses} lost of ${p.items}`,
  );
}
