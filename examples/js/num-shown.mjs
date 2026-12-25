import { ground } from "@fastwsp/fastwsp";
const { Shown, verifyReading } = ground.num;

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

// an order for loaves of at least 0.54 kg, weighed on the bakery's old scale, which shows
// one place, and on its new one, which shows two: a reading stands for every weight that
// rounds to it, between two ends, and says of 0.54 only what both ends say
const least = "27/50";
for (const reading of ["0.5", "0.50", "0.54", "0.56"]) {
  const s = Shown.read(reading);
  console.log(`${reading} kg: ${s.lo} to ${s.hi}, against 0.54: ${s.against(least)}`);
}
// a quarter kilo, rounded with ties to even, shows 0.2 and lies at its upper end
const quarter = Shown.read("0.2");
console.log(`0.2 kg: ${quarter.lo} to ${quarter.hi}, against 1/4: ${quarter.against("1/4")}`);

// each reading written back as its one decimal, and a weight already on its places
const back = ["007.10", "-0.0"].map((d) => `${d} as ${Shown.read(d).decimal()}`);
const placed = new Shown(least, 2).decimal();
console.log(`written back: ${back.join(", ")}; 27/50 at 2 places: ${placed}`);

// the new scale's reading as bytes and their digest; the checker, which reads the text
// itself, holds its ends and its side, and finds an upper end of 1/2
const s = Shown.read("0.50");
console.log(`0.50: ${s.bytes().length} bytes, digest ${s.digest().slice(0, 16)}`);
const check = (hi) => verdict(verifyReading("0.50", least, s.lo, hi, "below"));
console.log(`  its reading checked: ${check(s.hi)}`);
console.log(`  an upper end of 1/2: ${check("1/2")}`);

// refused: a reading with a decimal comma, one of 37 digits, and a third at two places
console.log(`0,5: ${refusal(() => Shown.read("0,5"))}`);
console.log(`37 digits: ${refusal(() => Shown.read("1".repeat(37)))}`);
console.log(`a third: ${refusal(() => new Shown("1/3", 2))}`);
