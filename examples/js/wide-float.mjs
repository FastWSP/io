import { ground } from "@fastwsp/fastwsp";
const { Rational } = ground.num;
const { WideRational, checkEnclosure, checkF64, checkF64Exact } = ground.wide;
const { checkNearestExact, f64Of, nearestF64Of } = ground.wide;

// what a refusal says, or that the thing was accepted
const refusal = (run) => {
  try {
    run();
    return "accepted";
  } catch (e) {
    return `${e.name}: ${e.message}`;
  }
};
// a float's 64 bits, as one whole number and in hex
const view = new DataView(new ArrayBuffer(8));
const bits = (x) => {
  view.setFloat64(0, x);
  return view.getBigUint64(0);
};
const hex = (x) => bits(x).toString(16).padStart(16, "0");
const whole = (n) => WideRational.parse(String(n), 64);
// the product of a fraction and the whole numbers from one to another
const times = (value, from, to) => {
  let product = value.mul(whole(1));
  for (let k = from; k <= to; k++) {
    const next = product.mul(whole(k));
    product.free();
    product = next;
  }
  return product;
};
// the four directions, by name
const DIRECTIONS = ["nearest_even", "floor", "ceiling", "towards_zero"];

// a lamp lights with a chance of 0.98, and a string of 40 in series lights only when every
// lamp does: the chance is an exact fraction, and each direction gives a float near it
const lamp = WideRational.parse("0.98", 64);
let lit = whole(1);
for (let n = 1; n <= 40; n++) {
  const next = lit.mul(lamp);
  lit.free();
  lit = next;
}
console.log(`a lamp lights with a chance of ${lamp}; all 40 lit, as a float:`);
for (const d of DIRECTIONS) console.log(`  ${d}: ${lit.toF64(d)}`);
// the two floats either side of it, the floor's and the ceiling's, one step apart in bits
const [lo, hi] = lit.encloseF64();
console.log(`  between ${hex(lo)} and ${hex(hi)}`);
// the checkers read a claim by its bits and decide it apart from the method: the two ends
// pass, swapped they do not, and the floor's float is not the nearest
const held = checkEnclosure(lit, lo, hi);
const swapped = checkEnclosure(lit, hi, lo);
const nearest = checkF64(lit, lo, "nearest_even");
console.log(`  checked: ${held}; swapped: ${swapped}; the floor's as the nearest: ${nearest}`);

// the float 0.98 is not the chance 0.98: read from its bits, it is the fraction it is, a
// little below the lamp's
const written = WideRational.fromF64(0.98, 64);
console.log(`the float 0.98 is ${written}, below 49/50: ${written.compare(lamp) < 0}`);
const [down, up] = lamp.encloseF64();
console.log(`  49/50 lies between ${down} and ${up}`);
// a claim given by its value: the float's is the floor of 49/50 and the nearest to it, and
// 49/50 itself is no float's value
const asFloor = checkF64Exact(lamp, written, "floor");
const [asNearest, itself] = [checkNearestExact(lamp, written), checkNearestExact(lamp, lamp)];
console.log(`  as the floor: ${asFloor}; as the nearest: ${asNearest}; 49/50: ${itself}`);

// a Rational holds the chance for up to 22 lamps, and its own float is within three units
// of the last place: where it is not the nearest, how many units from it
const step = new Rational(49, 50);
let r = new Rational(1, 1);
const off = [];
for (let n = 1; n <= 22; n++) {
  const next = r.mul(step);
  r.free();
  r = next;
  const units = Number(bits(r.toNumber()) - bits(nearestF64Of(r)));
  if (units !== 0) off.push(`${n} lamps ${units > 0 ? "+" : ""}${units}`);
}
console.log(`a Rational's own float, in units from the nearest: ${off.join(", ")}`);
const [own, near, floor] = [r.toNumber(), f64Of(r, "nearest_even"), f64Of(r, "floor")];
console.log(`  for 22: its own ${own}, the nearest ${near}, the floor ${floor}`);

// the orders of 171 lamps along the string, 171!, pass the largest float, and the nearest
// is refused; the edge says what to give instead
const orders = times(whole(1), 2, 171);
console.log(`the orders of 171 lamps, to nearest: ${refusal(() => orders.toF64())}`);
// extended, the floats run on to infinity: down it is the largest float, up it is +∞
const below = orders.toF64("floor", "extended");
const above = orders.toF64("ceiling", "extended");
console.log(`  extended: the floor ${hex(below)}, the ceiling ${hex(above)}`);
// largest gives the largest float in every direction, the ceiling's below the value
const saturated = DIRECTIONS.every((d) => orders.toF64(d, "largest") === Number.MAX_VALUE);
console.log(`  largest, the largest float in all four directions: ${saturated}`);
// an enclosure holds the value, so extended it ends at +∞, and largest is refused
const [first, last] = orders.encloseF64("extended");
console.log(`  enclosed, extended: ${hex(first)} to ${hex(last)}`);
console.log(`  enclosed, largest: ${refusal(() => orders.encloseF64("largest"))}`);

// the chance that a shuffle of 200 lamps comes out in one order, 1/200!, is below the
// least float: to nearest it is 0, and its enclosure holds it above 0
const shuffles = times(orders, 172, 200);
const once = whole(1).div(shuffles);
console.log(`one order of 200 lamps in a shuffle, to nearest: ${hex(once.toF64())}`);
const [none, least] = once.encloseF64();
console.log(`  enclosed: ${hex(none)} to ${hex(least)}`);
// the least float read exactly is one over 2^1074, a denominator of 17 limbs, and 16 are
// refused; the words are the refusal's own and speak of evaluations
const exact = WideRational.fromF64(least, 17);
const size = `${exact.denominator.bits} bits in ${exact.denominator.limbs} limbs`;
console.log(`  the least float is ${exact.numerator}/2^1074, ${size}`);
console.log(`  under 16 limbs: ${refusal(() => WideRational.fromF64(least, 16))}`);
// a claim of 0 as the ceiling does not pass, and the least float does
const [zero, smallest] = [checkF64(once, 0, "ceiling"), checkF64(once, least, "ceiling")];
console.log(`  0 claimed as the ceiling: ${zero}; the least float: ${smallest}`);
for (const value of [lamp, lit, written, orders, shuffles, once, exact]) value.free();
for (const value of [step, r]) value.free();
