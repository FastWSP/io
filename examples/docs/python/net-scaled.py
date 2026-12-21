from fastwsp.ground.net import forward, scaled
from fastwsp.ground.text import parse

net = parse("arch 2-1 linear\nL1.W[:, :] = [1/2, 1/3]\nL1.b[:] = [1/6]")
domain = [[0, 1, 2], [0, 1, 2]]
whole = scaled(net, domain)
# Computed in whole numbers, it gives the network's own outputs.
for x in [[0, 0], [1, 2], [2, 1]]:
    assert whole.forward(x) == forward(net, x)
