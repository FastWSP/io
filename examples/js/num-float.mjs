import { ground } from "@fastwsp/fastwsp";
const { forward } = ground.net;

const tenths = ground.text.parse("arch 2-1 linear\nL1.W[:, :] = [1/10, 1/5]");
console.log("exact", ...forward(tenths, [1, 1]), "float", ...forward(tenths, [1, 1], "float"));
console.log("bound", ground.num.floatError(tenths, [[0, 1], [0, 1]]));

const halves = ground.text.parse("arch 2-1 linear\nL1.W[:, :] = [1/2, 1/4]");
console.log("bound", ground.num.floatError(halves, [[0, 1, 2], [0, 1, 2]]));
