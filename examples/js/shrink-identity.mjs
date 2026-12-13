import { ground, know, make } from "@fastwsp/fastwsp";
const { render } = ground.text;
const { addIdentityLayer, addNearIdentityLayer } = make.grow;

const net = ground.text.parse("arch 2-2-1 relu linear\nL1.W[:, :] = [1, -1, 1, 1]\nL2.W[:, :] = [2, 3]");
for (const [label, grown] of [["plain", addIdentityLayer(net, "L1")],
                              ["paired", addIdentityLayer(net, "L1", true)],
                              ["near, tanh", addNearIdentityLayer(net, "L1", "1/100")]]) {
  const shrunk = know.shrink.dropIdentityLayers(grown);
  console.log(`${label}: ${render(grown).split("\n")[0]}`);
  const note = shrunk.equals(net) ? "(the network it grew from)" : "(kept)";
  console.log("  ->", render(shrunk).split("\n")[0], note);
}
