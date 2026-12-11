import { ground, make } from "@fastwsp/fastwsp";
const { check } = ground.gate;

const d5 = make.data.fromRule("D5").reference;
const odd = [[[[1, NaN]], [2e7], "linear"]];
console.log("reference:", check(d5, 3, 3, 57).join(" ") || "passes");
console.log("at most 50:", check(d5, 3, 3, 50).join(" "));
console.log("two outputs:", check(d5, 3, 2, 57).join(" "));
console.log("NaN and 2e7:", check(odd, 2, 1, 57).join(" "));
