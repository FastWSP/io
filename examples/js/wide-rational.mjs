import { ground } from "@fastwsp/fastwsp";
const { WideInteger, WideRational, checkFraction, checkNearest } = ground.wide;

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
// a whole number to a whole power, by repeated products
const power = (base, n) => {
  let value = wide(1);
  for (let i = 0; i < n; i++) value = value.mul(wide(base));
  return value;
};

// a string of 40 lamps in series lights only when every lamp does, and each lights with a
// chance of 0.98, read as the fraction it is, in lowest terms
const lamp = WideRational.parse("0.98", 64);
console.log(`a lamp lights with a chance of ${lamp}`);
// the chance that the first 1, 2, … 40 of them all light, each exact
const chances = [WideRational.parse("1", 64)];
for (let n = 1; n <= 40; n++) chances.push(chances[n - 1].mul(lamp));
const lit = chances[40];
const [top, bottom] = [lit.numerator, lit.denominator];
const sizes = `${top.toString().length} digits over ${bottom.toString().length}`;
console.log(`all 40 lit: a chance of ${sizes}, ${top.bits} and ${bottom.bits} bits`);
// its first six decimal places, by the division of two whole numbers
const places = top.mul(wide(1000000)).divRem(bottom).quotient;
console.log(`  its first six places: 0.${places}`);
// a Rational holds two i128, and refuses what passes them
console.log(`  as a Rational: ${refusal(() => lit.toRational())}`);

// under a budget of 2 limbs a part, 22 lamps fit and the 23rd is refused; the words are
// the refusal's own and speak of evaluations; the number is the budget
const narrow = chances[22].withBudget(2);
console.log(`under 2 limbs: 22 lamps, ${narrow.denominator.limbs} limbs`);
console.log(`  a 23rd lamp: ${refusal(() => narrow.mul(lamp))}`);

// two chances that part in the fourth place, compared exactly: 40 lamps at 0.98 or 20 at
// 0.96, since 0.98 · 0.98 is 0.9604
const dimmer = WideRational.parse("0.96", 64);
let twenty = WideRational.parse("1", 64);
for (let n = 1; n <= 20; n++) twenty = twenty.mul(dimmer);
console.log(`40 at 0.98 likelier lit than 20 at 0.96: ${lit.compare(twenty) > 0}`);
// the 40th lamp's share: the chance for 40 over the chance for 39, back in lowest terms
console.log(`the 40th lamp's share: ${lit.div(chances[39])}`);

// the checker multiplies and compares, and reduces nothing: the chance as written, 98^40
// over 100^40, is the fraction; over 100^39 it is not
const written = power(98, 40);
const held = checkFraction(written, power(100, 40), lit);
const short = checkFraction(written, power(100, 39), lit);
console.log(`checked as 98^40 over 100^40: ${held}; over 100^39: ${short}`);

// the bytes are a line, the numerator's limbs and the denominator's; read takes a budget
const data = lit.bytes();
const read = WideRational.read(data, 64);
console.log(`${data.length} bytes, digest ${lit.digest().slice(0, 16)}`);
console.log(`  read back the same: ${read.equals(lit)}`);
console.log(`  read under 3 limbs: ${refusal(() => WideRational.read(data, 3))}`);

// the float nearest to a fraction, a tie going to the even one: one division of whole
// numbers, and no float arithmetic on the way
const near = lit.nearestF64();
console.log(`the nearest float to all 40 lit: ${near}`);
console.log(`  to one lamp's chance: ${lamp.nearestF64()}`);
// the float whose bits are one more than the nearest's
const view = new DataView(new ArrayBuffer(8));
view.setFloat64(0, near);
view.setBigUint64(0, view.getBigUint64(0) + 1n);
const above = view.getFloat64(0);
// the checker sets the chance between the midpoints to the float's two neighbours, by the
// order of fractions: the float above is refused
const [fit, past] = [checkNearest(lit, near), checkNearest(lit, above)];
console.log(`  checked: ${fit}; the float above it: ${past}`);
const made = [lamp, top, bottom, places, narrow, dimmer, twenty, written, read];
for (const value of [...chances, ...made]) value.free();
