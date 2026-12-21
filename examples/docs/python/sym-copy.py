from fastwsp.ground.text import parse
from fastwsp.law.sym import canonical, symmetric_copy
from fastwsp.law.table import same_function

xor = parse("arch 2-2-1 relu linear\nL1.W[:, :] = [1, 1, 1, 1]\nL1.b[:] = [0, -1]\n"
            "L2.W[:, :] = [1, -2]\nL2.b[:] = [0]")
copy = symmetric_copy(xor, 2026)
bits = [[0, 1]] * 2
assert same_function(copy, xor, bits)
assert canonical(copy) == canonical(xor)
# The same seed draws the same copy.
assert symmetric_copy(xor, 2026) == copy
