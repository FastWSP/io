import { ground, know } from "@fastwsp/fastwsp";

const net = ground.text.parse(`arch 1-2-2-1 relu relu linear
L1.W[:, :] = [1, -1]
L2.W[:, :] = [1, 0, 0, 1]
L3.W[:, :] = [2, 0]`);
const shrunk = know.shrink.dropUnheard(net);
console.log("widths", `[${net.widths.join(", ")}]`, "->", `[${shrunk.widths.join(", ")}]`);
console.log(ground.text.render(shrunk));
