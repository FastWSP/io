import { ground } from "@fastwsp/fastwsp";
const { Division, Root, WideInteger, checkDivision, checkRoot, divideDigits } = ground.wide;

// what a refusal says, or that the thing was accepted
const refusal = (run) => {
  try {
    run();
    return "accepted";
  } catch (e) {
    return `${e.name}: ${e.message}`;
  }
};
const wide = (n) => new WideInteger(n, 64);

// the orders in which a number of runners can cross a line, no two together: for 40
// runners, 40 · 39 · … · 1, exact, under the default budget of 64 limbs
const orders = [wide(1)];
for (let n = 1; n <= 40; n++) orders.push(orders[n - 1].mul(wide(n)));
const whole = orders[40];
const text = whole.toString();
console.log(`40 runners: ${text} orders`);
console.log(`  ${text.length} digits in ${whole.limbs} limbs of 64 bits, ${whole.bits} bits`);
// an i128 holds 127 bits and a sign: the orders of 33 runners fit it, and 34's do not
console.log(`33 runners: ${orders[33].bits} bits; 34 runners: ${orders[34].bits} bits`);

// a budget of 2 limbs holds the orders of 34 runners; a 35th is refused, never cut short;
// the words are the refusal's own and speak of evaluations; the number is the budget
const narrow = orders[34].withBudget(2);
console.log(`under 2 limbs: 34 runners, ${narrow.limbs} limbs`);
console.log(`  a 35th runner: ${refusal(() => narrow.mul(wide(35)))}`);

// the orders of 40 over those of 38 are 40 · 39, nothing left over
const over = whole.divRem(orders[38]);
console.log(`the orders of 40 over 38's: ${over.quotient}, remainder ${over.remainder}`);
// 40 · 39 · … · 1 has 38 factors of 2, so it shares 2^38 with 2^160
const half = new WideInteger(2n ** 80n, 64);
const twos = half.mul(half);
const shared = whole.gcd(twos);
console.log(`shared with 2^160: ${shared}, which is 2^${shared.bits - 1}`);

// division is Euclidean, its remainder never negative: 45 minutes before the hour fall in
// the hour before it, at minute 15
const early = wide(-45).divRem(wide(60));
console.log(`-45 minutes by 60: hour ${early.quotient}, minute ${early.remainder}`);
// the checker multiplies and adds, and divides nothing: 0 · 60 − 45 is −45 as arithmetic,
// and the checker answers false, its remainder being negative
const held = checkDivision(wide(-45), wide(60), new Division(wide(-1), wide(15)));
const below = checkDivision(wide(-45), wide(60), new Division(wide(0), wide(-45)));
console.log(`  checked: hour -1, minute 15 ${held}; hour 0, minute -45 ${below}`);

// long division by hand in base 16, its digits least significant first: 12389 by 259, one
// estimate lowered and one taken back, each step counted
const digits = (list) => [...list].join(" ");
const hand = divideDigits([5n, 6n, 0n, 3n], [3n, 0n, 1n], 4);
const [quotient, remainder] = [digits(hand.quotient), digits(hand.remainder)];
console.log(`12389 by 259 in base 16: ${quotient}, remainder ${remainder}`);
console.log(`  ${hand.corrections} correction, ${hand.addBacks} add-back`);
const same = wide(12389).divRem(wide(259));
console.log(`  in limbs of 64 bits: ${same.quotient}, remainder ${same.remainder}`);

// the bytes are a line and the limbs; the budget is not among them, and read takes one
const data = whole.bytes();
const read = WideInteger.read(data, 64);
console.log(`${data.length} bytes, digest ${whole.digest().slice(0, 16)}`);
console.log(`  read back the same: ${read.equals(whole)}`);
console.log(`  read under 2 limbs: ${refusal(() => WideInteger.read(data, 2))}`);

// the floor of the square root, with what is left over: the one root whose square is not
// above the orders of 40 while the next one's is, by Newton's iteration on whole numbers
const root = whole.sqrtRem();
console.log(`the root of the orders of 40: ${root.root}, remainder ${root.remainder}`);
// the checker multiplies once and never divides: one less as the root, with 2s − 1 more
// left over, sums to the orders again and is refused, more than twice the root being left
const twice = root.root.add(root.root);
const [less, more] = [root.root.sub(wide(1)), root.remainder.add(twice).sub(wide(1))];
const forged = new Root(less, more);
const checks = [root, forged].map((claim) => checkRoot(whole, claim));
console.log(`  checked: ${checks[0]}; one less, the rest left over: ${checks[1]}`);
console.log(`  the root of -1: ${refusal(() => wide(-1).sqrtRem())}`);
const made = [narrow, over, half, twos, shared, early, hand, same, read];
const rooted = [root, twice, less, more, forged];
for (const value of [...orders, ...made, ...rooted]) value.free();
