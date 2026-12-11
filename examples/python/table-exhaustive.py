from fastwsp.ground.text import parse
from fastwsp.law.table import tabulate

xor = parse("""arch 2-2-1 relu linear
L1.W[:, :] = [1, 1, 1, 1]
L1.b[:] = [0, -1]
L2.W[:, :] = [1, -2]""")
for x, y in tabulate(xor, [[0, 1], [0, 1]]):
    print(x[0], x[1], "->", y[0])
