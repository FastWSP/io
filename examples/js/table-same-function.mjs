import { ground, law } from "@fastwsp/fastwsp";

const xor = ground.text.parse(`arch 2-2-1 relu linear
L1.W[:, :] = [1, 1, 1, 1]
L1.b[:] = [0, -1]
L2.W[:, :] = [1, -2]`);
const gap = ground.text.parse(`arch 2-2-1 relu linear
L1.W[:, :] = [1, -1, -1, 1]
L2.W[:, :] = [1, 1]`);
console.log("on 0..1", law.table.sameFunction(xor, gap, [[0, 1], [0, 1]]));
console.log("on 0..2", law.table.sameFunction(xor, gap, [[0, 1, 2], [0, 1, 2]]));
