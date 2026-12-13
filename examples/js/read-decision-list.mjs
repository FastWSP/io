import { know } from "@fastwsp/fastwsp";
const { RuleList } = know.read;

const reading = new RuleList("if x0 <= 1: 1\nelif x1 >= 1 and x0 - x2 >= 1: 2\nelif x1 >= 1: 1\nelse: 0", 3, 3);
console.log(String(reading));
console.log("size", reading.size);
console.log("at [1, 7, 0]:", reading.decide([1, 7, 0]), " at [5, 3, 1]:", reading.decide([5, 3, 1]));
const reordered = new RuleList("if x0 < 2: 1\nelif x0 - x2 >= 1 and x1 >= 1: 2\nelif x1 >= 1: 1\nelse: 0", 3, 3);
console.log("reordered comparisons:", reading.equals(reordered) ? "equal" : "different");

try {
  new RuleList("if x0 * x1 >= 1: 1\nelse: 0", 3, 3);
} catch (e) {
  console.log(e.name, e.message);
}
