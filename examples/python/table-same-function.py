from fastwsp.ground.text import parse
from fastwsp.law.table import same_function

xor = parse("""arch 2-2-1 relu linear
L1.W[:, :] = [1, 1, 1, 1]
L1.b[:] = [0, -1]
L2.W[:, :] = [1, -2]""")
gap = parse("""arch 2-2-1 relu linear
L1.W[:, :] = [1, -1, -1, 1]
L2.W[:, :] = [1, 1]""")
print("on 0..1", same_function(xor, gap, [[0, 1], [0, 1]]))
print("on 0..2", same_function(xor, gap, [[0, 1, 2], [0, 1, 2]]))
