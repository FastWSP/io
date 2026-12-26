import { ground, law } from "@fastwsp/fastwsp";
const { forward } = ground.net;
const { Rational } = ground.num;

const x = [1, -2, 3];
console.log("bound", law.count.roundingShift(x, 3));
for (const w of ["1/3, 2/3, 1/7", "1/2000, -1/2000, 1/2000"]) {
  const unit = ground.text.parse(`arch 3-1 linear\nL1.W[:, :] = [${w}]\nL1.b[:] = [1/2000]`);
  const rounded = ground.text.parse(ground.text.render(unit, null, 3));
  const [after, before] = [forward(rounded, x)[0], forward(unit, x)[0]];
  const moved = Rational.parse(after).sub(Rational.parse(before)).abs();
  console.log("moved", String(moved));
}
