from fastwsp.ground.text import parse
from fastwsp.law.table import tabulate

and_ = parse("arch 2-1-1 relu linear\nL1.W[:, :] = [1, 1]\nL1.b[:] = [-1]\nL2.W[:, :] = [1]")
bits = [[0, 1]] * 2
outs = [y[0] for _, y in tabulate(and_, bits)]
assert outs == [0, 0, 0, 1]
