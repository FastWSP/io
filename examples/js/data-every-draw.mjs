import { make } from "@fastwsp/fastwsp";

for (const name of ["D1", "D2", "D6"]) {
  const d = make.data.checkEveryDraw(name);
  console.log(`${name}: ${d.count} tables, smallest class share ${d.smallestShare}`);
  console.log("  compiled list right on every point:", d.compilerExact);
}

try {
  make.data.checkEveryDraw("D5");
} catch (e) {
  console.log(e.name, e.message);
}
