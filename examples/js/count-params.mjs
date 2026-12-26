import { law, make } from "@fastwsp/fastwsp";

console.log("500-32-32-5 params", law.count.params([500, 32, 32, 5]));
const d5 = make.data.fromRule("D5").reference;
const [count, weights] = [law.count.params(d5.widths), d5.weights().length];
console.log("D5 widths", `[${d5.widths.join(", ")}]`, "params", count, "weights", weights);
