import { ground } from "@fastwsp/fastwsp";
const { Rational } = ground.num;

const a = Rational.parse("0.1"), b = Rational.parse("0.2");
console.log("float", 0.1 + 0.2, 0.1 + 0.2 === 0.3);
console.log("exact", String(a.add(b)), a.add(b).equals(Rational.parse("0.3")));
const r = new Rational(6, -4);
console.log("6/-4 is", String(r), "numerator", r.numerator, "denominator", r.denominator);

try {
  a.div(0);
} catch (e) {
  console.log(e.name, e.message);
}
