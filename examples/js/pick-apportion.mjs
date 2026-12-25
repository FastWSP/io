import { ground } from "@fastwsp/fastwsp";
const { Shares, apportion, verifyShares } = ground.pick;

// what the checker says of shares: that they hold, or each reason they fail, a line each
const verdict = (reasons) => (reasons.length ? ["fails", ...reasons].join("\n  ") : "holds");

// four villages share the 11 seats of a festival committee by how many live in each
const villages = ["Ashby", "Brook", "Coldwell", "Dunmore"];
const people = [2900, 1900, 800, 600];
const lived = villages.map((village, i) => `${village} ${people[i]}`).join(", ");
console.log(`11 seats among ${lived}`);
// each method's one fair answer: by largest remainders, by rounding down, at one half
const seated = (seats) => seats.map((n, i) => `${villages[i]} ${n}`).join(", ");
for (const method of ["hamilton", "jefferson", "webster"]) {
  const shares = apportion(people, 11, method);
  console.log(`  ${method}: ${seated(shares.only)}`);
  shares.free();
}
// a twelfth seat by largest remainders takes one of Coldwell's
const twelve = apportion(people, 12, "hamilton");
console.log(`12 seats, hamilton: ${seated(twelve.only)}`);

// Dunmore grows to 800, as many as Coldwell: by largest remainders the last seat is as
// fairly one's as the other's, and the value holds both answers, picking neither
const grown = [2900, 1900, 800, 800];
const tie = apportion(grown, 11, "hamilton");
const between = `${tie.open} open between ${tie.tied.map((i) => villages[i]).join(" and ")}`;
console.log(`Dunmore at 800: ${seated(tie.sure)} sure, ${between}`);
// the committee settles a tie by its own rule: the value gives each choice's answer
for (const chosen of tie.tied) {
  console.log(`  to ${villages[chosen]}: ${seated(tie.answer([chosen]))}`);
}
// two answers asked whether they are fair: the second gives the open seat to Brook
const asked = [[5, 3, 2, 1], [5, 4, 1, 1]];
const fair = asked.map((seats) => `${seats.join(" ")} ${tie.contains(seats)}`);
console.log(`fair by largest remainders: ${fair.join("; ")}`);
// its text is its bytes, and the SHA-256 names it
const parts = tie.text().trimEnd().split("\n");
console.log(`its text: ${parts.join("; ")}, digest ${tie.digest().slice(0, 16)}`);

// the checker scales the claims again and calls nothing of apportion
console.log(`the shares made: ${verdict(verifyShares(grown, tie))}`);
// the seat given to Coldwell outright, as if nothing tied
const outright = new Shares("hamilton", 11, [5, 3, 2, 1], [], 0);
console.log(`Coldwell outright: ${verdict(verifyShares(grown, outright))}`);
for (const value of [twelve, tie, outright]) value.free();
