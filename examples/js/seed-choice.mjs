import { ground } from "@fastwsp/fastwsp";
const { Choice, choose, verifyChoice } = ground.seed;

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

// the jumble sale's raffle: the baker with 1 ticket, the school with 2 and the tea room
// with 3, one drawn in proportion to its tickets on the stream choice of seed 7 at 0, in
// at most 100 uniform draws: a round picks one and accepts it with its tickets over 3
const names = ["the baker", "the school", "the tea room"];
const tickets = ["1", "2", "3"];
// a draw: the option, the uniform draws it made and the rounds it refused
const told = (c) => `${names[c.index]}, in ${c.draws} draws, ${c.refused} refused`;
const won = choose(tickets, "plain", 7, "choice", 0, 100);
console.log(`the first prize: ${told(won)}`);
const size = `${won.bytes().length} bytes, digest ${won.digest().slice(0, 16)}`;
console.log(`  words read ${won.used}; ${size}`);
// five more prizes, each drawn from where the one before stopped
const prizes = [];
for (let k = 0, at = won.at + won.used; k < 5; k++) {
  const c = choose(tickets, "plain", 7, "choice", at, 100);
  prizes.push(`${names[c.index]} (${c.draws})`);
  at = c.at + c.used;
}
console.log(`  then: ${prizes.join(", ")}`);
// twice the tickets each, the same draw; a stall with none is never drawn
const doubled = choose(["2", "4", "6"], "plain", 7, "choice", 0, 100);
const none = choose(["0", "2", "3"], "plain", 7, "choice", 0, 100);
const [twice, without] = [names[doubled.index], names[none.index]];
console.log(`twice the tickets: ${twice}; the baker with none: ${without}`);

// the next word after "the jumble", drawn in proportion to exp of its score, sale 2, hall
// 1 and cakes 0, with no float; one added to every score changes nothing
const words = ["sale", "hall", "cakes"];
const next = [0, 1, 2, 3].map((at) => choose(["2", "1", "0"], "exp", 7, "word", at, 100));
const shifted = [0, 1, 2, 3].map((at) => choose(["3", "2", "1"], "exp", 7, "word", at, 100));
const same = next.every((c, k) => c.equals(shifted[k]));
const drawn = next.map((c) => words[c.index]).join(" ");
console.log(`the next word: ${drawn}; shifted, the same: ${same}`);

// the checker replays the rounds word by word, and finds a first prize said to be the
// tea room's
const check = (c) => verdict(verifyChoice(tickets, 7, "choice", c));
console.log(`  the first prize checked: ${check(won)}`);
console.log(`  said to be the tea room: ${check(new Choice("plain", 3, 2, 0n, 2n, 2, 0))}`);

// refused: a raffle with no tickets, one where nobody bought any, and a budget of one draw
console.log(`no tickets: ${refusal(() => choose([], "plain", 7, "choice", 0, 100))}`);
const nobody = ["0", "0", "0"];
console.log(`none bought: ${refusal(() => choose(nobody, "plain", 7, "choice", 0, 100))}`);
console.log(`one draw: ${refusal(() => choose(tickets, "plain", 7, "choice", 0, 1))}`);
