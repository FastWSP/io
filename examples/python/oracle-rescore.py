from fastwsp.ground.text import parse
from fastwsp.ground.net import forward
from fastwsp.law.table import agreement
from fastwsp.measure.oracle import rescore_exact

net = parse("arch 2-2 linear\nL1.W[:, :] = [0.3, 0, 0.1, 0.2]")
points = [([1, 1], 0), ([2, 0], 0), ([0, 2], 1), ([3, 3], 0)]
print("at [1, 1], float:", *forward(net, [1, 1], mode="float"))
print("at [1, 1], exact:", *forward(net, [1, 1]))
print("float score:", agreement(net, points, mode="float"))
print("exact re-score:", rescore_exact(net, points))
