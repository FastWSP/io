import { know, law, make } from "@fastwsp/fastwsp";
const { byPosition, byStructure } = know.read;

const t = make.data.fromRule("D5");
const reading = byPosition(t.reference);
console.log(String(reading));
const copy = law.sym.symmetricCopy(t.reference, 20261204);
console.log("symmetric copy, by position:", byPosition(copy) ?? "no reading");
const same = byStructure(copy).equals(reading);
console.log("symmetric copy, by structure:", same ? "the same reading" : "another");
