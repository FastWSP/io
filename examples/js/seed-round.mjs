import { ground } from "@fastwsp/fastwsp";
const { Rounded, roundOnto, verifyRounded } = ground.seed;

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
// a rounding: its two neighbours on the grid, the chance of going up, and the result
const told = (r) => `${r.low} or ${r.high}, up with chance ${r.chance}: ${r.result}`;

// a day's flour, 7/3 sacks, ordered in half sacks: rounded onto the halves, up with the
// chance of its remainder, by one uniform draw on the stream round of seed 7 at 0
const flour = "7/3";
const day = roundOnto(flour, "1/2", 7, "round", 0);
console.log(`7/3 sacks: ${told(day)}`);
const size = `${day.bytes().length} bytes, digest ${day.digest().slice(0, 16)}`;
console.log(`  words read ${day.used}; ${size}`);
// a week, each day read from where the one before stopped, since a rounding never moves
// the stream; each day's chance is the same 2/3
const week = [];
for (let d = 0, at = 0n; d < 7; d++) {
  const r = roundOnto(flour, "1/2", 7, "round", at);
  week.push(r.result);
  at = r.at + r.used;
}
console.log(`a week: ${week.join(" ")}`);

// the paper's two numbers: 1 + 0.1 onto the whole numbers, up with chance 1/10, and a
// value a quarter of the way, up with chance 1/4; on the grid nothing is drawn
for (const x of ["11/10", "5/4"]) {
  console.log(`${x}: ${told(roundOnto(x, "1", 7, "round", 0))}`);
}
const on = roundOnto("5/2", "1/2", 7, "round", 0);
console.log(`5/2 onto halves: ${told(on)}, words read ${on.used}`);
// moved by three half sacks, or twice the flour in whole sacks: one draw, the same way
const moved = roundOnto("23/6", "1/2", 7, "round", 0);
const twice = roundOnto("14/3", "1", 7, "round", 0);
console.log(`23/6 onto halves: ${told(moved)}; 14/3 onto wholes: ${told(twice)}`);

// the checker replays the draw from the words alone, and finds a day said to go down
console.log(`  the day checked: ${verdict(verifyRounded(7, "round", day))}`);
const down = new Rounded(flour, "1/2", "2", "5/2", "2/3", 0n, 1n, false);
console.log(`  said to go down: ${verdict(verifyRounded(7, "round", down))}`);

// refused: a grid of nothing, a part in 2^64, whose chance has too large a denominator,
// and a rounding said to read a word where nothing was drawn
const part = "1/18446744073709551616";
console.log(`a grid of 0: ${refusal(() => roundOnto(flour, "0", 7, "round", 0))}`);
console.log(`a part in 2^64: ${refusal(() => roundOnto(part, "1", 7, "round", 0))}`);
const forged = () => new Rounded("5/2", "1/2", "5/2", "5/2", "0", 0n, 1n, false);
console.log(`a word read on the grid: ${refusal(forged)}`);
