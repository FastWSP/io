from fractions import Fraction
from fastwsp.ground.text import parse, render
from fastwsp.make.grow import add_identity_layer, add_near_identity_layer
from fastwsp.know.shrink import drop_identity_layers

net = parse("arch 2-2-1 relu linear\nL1.W[:, :] = [1, -1, 1, 1]\nL2.W[:, :] = [2, 3]")
for label, grown in [("plain", add_identity_layer(net, "L1")),
                     ("paired", add_identity_layer(net, "L1", paired=True)),
                     ("near, tanh", add_near_identity_layer(net, "L1", Fraction(1, 100)))]:
    shrunk = drop_identity_layers(grown)
    print(f"{label}: {render(grown).splitlines()[0]}")
    note = "(the network it grew from)" if shrunk == net else "(kept)"
    print("  ->", render(shrunk).splitlines()[0], note)
