import { know, law, make } from "@fastwsp/fastwsp";
const { byStructure } = know.read;

const t = make.data.fromRule("D5");
const reading = byStructure(t.reference);
console.log(String(reading));
const copy = law.sym.symmetricCopy(t.reference, 20261204);
const same = byStructure(copy).equals(reading);
console.log("symmetric copy:", same ? "the same reading" : "another reading");
console.log("outputs 1 and 2 swapped:");
const swapped = make.fault.plant(t.reference, "swapped_outputs", { rows: [1, 2] });
console.log(String(byStructure(swapped)));
const hot = make.fault.plant(t.reference, "hot_unit", { unit: 3 });
console.log("hot unit 3:", byStructure(hot) ?? "no reading");
