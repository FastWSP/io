import { ground } from "@fastwsp/fastwsp";
const { maximize, verify } = ground.lp;

// a workshop makes chairs x and tables y: 3 and 2 a piece,
// wood for 4, labour for 6, room for 3 chairs
const rows = [[[1, 1], 4], [[1, 3], 6], [[1, 0], 3], [[-1, 0], 0], [[0, -1], 0]];
const g = [3, 2];
const show = (v) => `[${v.join(", ")}]`;

const answer = maximize(rows, g);
const [tag, value, x, u] = answer;
console.log(`${tag}: ${value} at ${show(x)}, multipliers ${show(u)}`);
console.log("its certificate checks:", verify(rows, g, answer).length ? "no" : "yes");
// the multipliers price the rows: u · beta is the same maximum,
// so no point can do better
const priced = u.reduce((a, ui, r) => a + Number(ui) * rows[r][1], 0);
console.log("u . beta =", String(priced));
const claim = ["optimal", "12", x, u];
console.log("a better claim is refused:", verify(rows, g, claim).join("; "));

// drop the room for chairs and the floors: the profit grows without end,
// and the ray says which way
const [tag2, x2, ray] = maximize([[[1, 1], 4]], [1, 2]);
console.log(`${tag2}: from ${show(x2)} along ${show(ray)}`);
// ask for more than 4 and less than 3 at once: the multipliers add the rows to 0 <= -1
const [tag3, y] = maximize([[[1], 3], [[-1], -4]], [1]);
console.log(`${tag3}: multipliers ${show(y)}`);
