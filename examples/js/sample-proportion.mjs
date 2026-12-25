import { measure } from "@fastwsp/fastwsp";
const { Proportion, checkProportion, proportion, proportionAtLeast } = measure.sample;

// what a refusal says, or that the thing was accepted
const refusal = (run) => {
  try {
    run();
    return "accepted";
  } catch (e) {
    return `${e.name}: ${e.message}`;
  }
};

// a gardener sowed 30 beans of one kind, and 24 came up; two limits for the share of all
// beans of that kind that come up hold the true share with a chance of at least 19 in 20,
// whatever it is: alpha is 1/20, half of it on each side
const [came, sown, alpha] = [24, 30, "1/20"];
// each end is a point of a grid and never rounded: the true limit lies less than a step
// above the lower end and less than a step below the upper, so a finer pair lies inside
const coarse = proportion(came, sown, alpha, 8, 64);
const fine = proportion(came, sown, alpha, 16, 64);
console.log(`${came} of ${sown} came up; the limits for the share, alpha ${alpha}:`);
console.log(`  on a grid of 256ths, from ${coarse.lower} to ${coarse.upper}`);
console.log(`  on a grid of 65536ths, from ${fine.lower} to ${fine.upper}`);

// whether the share is at least a stated one, decided exactly, with no grid
const decide = (share) => proportionAtLeast(came, sown, alpha, share, 64);
console.log(["1/2", "3/5", "5/8"].map((s) => `at least ${s} ${decide(s)}`).join(", "));

// the check sums the other side of each tail, and never calls the method; the lower end
// moved a step of 1/256 either way, to 79/128 or to 39/64, is answered false
const moved = (lower) => new Proportion(came, sown, alpha, 8, lower, coarse.upper);
const [up, down] = [moved("79/128"), moved("39/64")];
const checks = [coarse, up, down].map((claim) => checkProportion(claim, 64));
console.log(`checked: ${checks[0]}; a step higher: ${checks[1]}; a step lower: ${checks[2]}`);

// a budget of fewer limbs stops at a coarser grid, whose pair still holds the limits;
// three limbs do not reach the first level and are refused, the message saying
// evaluations where it counts limbs
for (const limbs of [6, 4]) {
  const short = proportion(came, sown, alpha, 16, limbs);
  const ends = `${short.bits} bits, ${short.lower} to ${short.upper}`;
  console.log(`${limbs} limbs: ${ends}, checked: ${checkProportion(short, 64)}`);
  short.free();
}
console.log(`3 limbs: ${refusal(() => proportion(came, sown, alpha, 16, 3))}`);

// the lower end is 0 where none came up, and the upper end is 1 where all did
for (const seen of [0, sown]) {
  const ends = proportion(seen, sown, alpha, 8, 64);
  console.log(`${seen} of ${sown}: from ${ends.lower} to ${ends.upper}`);
  ends.free();
}

// the bytes: a line filled to 24, the two counts, then alpha and the two ends
const bytes = coarse.bytes();
const head = new TextDecoder().decode(bytes.subarray(0, 24)).trimEnd();
console.log(`${bytes.length} bytes, "${head}", digest ${coarse.digest().slice(0, 16)}`);

// refused: more beans up than were sown, no chance left outside, and a grid past 64 bits
console.log(`31 of 30: ${refusal(() => proportion(31, sown, alpha, 8, 64))}`);
console.log(`alpha 0: ${refusal(() => proportion(came, sown, "0", 8, 64))}`);
console.log(`65 bits: ${refusal(() => proportion(came, sown, alpha, 65, 64))}`);
for (const value of [coarse, fine, up, down]) value.free();
