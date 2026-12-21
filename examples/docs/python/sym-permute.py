from fastwsp.ground.text import parse
from fastwsp.law.sym import permute
from fastwsp.law.table import same_function

xor = parse("arch 2-2-1 relu linear\nL1.W[:, :] = [1, 1, 1, 1]\nL1.b[:] = [0, -1]\n"
            "L2.W[:, :] = [1, -2]\nL2.b[:] = [0]")
swapped = permute(xor, "L1", [1, 0])
bits = [[0, 1]] * 2
# Other weights, the same function.
assert swapped != xor
assert same_function(swapped, xor, bits)
