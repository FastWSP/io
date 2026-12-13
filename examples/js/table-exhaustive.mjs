import { ground, law } from "@fastwsp/fastwsp";

const xor = ground.text.parse(`arch 2-2-1 relu linear
L1.W[:, :] = [1, 1, 1, 1]
L1.b[:] = [0, -1]
L2.W[:, :] = [1, -2]`);
for (const [x, y] of law.table.tabulate(xor, [[0, 1], [0, 1]])) console.log(x[0], x[1], "->", y[0]);
