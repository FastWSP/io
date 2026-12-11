from fastwsp.ground.net import forward
from fastwsp.ground.num import float_error
from fastwsp.ground.text import parse

tenths = parse("arch 2-1 linear\nL1.W[:, :] = [1/10, 1/5]")
print("exact", *forward(tenths, [1, 1]), "float", *forward(tenths, [1, 1], "float"))
print("bound", float_error(tenths, [[0, 1], [0, 1]]))

halves = parse("arch 2-1 linear\nL1.W[:, :] = [1/2, 1/4]")
print("bound", float_error(halves, [[0, 1, 2], [0, 1, 2]]))
