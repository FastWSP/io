from fastwsp import Refused
from fastwsp.ground.text import parse
from fastwsp.law.sym import rescale
from fastwsp.law.table import same_function

xor = parse("arch 2-2-1 relu linear\nL1.W[:, :] = [1, 1, 1, 1]\nL1.b[:] = [0, -1]\n"
            "L2.W[:, :] = [1, -2]\nL2.b[:] = [0]")
bits = [[0, 1]] * 2
scaled = rescale(xor, "L1", 1, 3)
assert same_function(scaled, xor, bits)
# relu(−3z) is not −3 relu(z): a negative factor is refused on a relu unit.
try:
    rescale(xor, "L1", 1, -3)
    raise AssertionError("a negative factor was taken on a relu unit")
except Refused:
    pass
