from fastwsp import Refused
from fastwsp.ground.text import parse
from fastwsp.law.sym import flip
from fastwsp.law.table import same_function

# A linear hidden layer is odd, so negating a unit in and out keeps the function.
net = parse("arch 2-2-1 linear linear\nL1.W[:, :] = [1, 2, 3, 4]\nL1.b[:] = [1, 0]\n"
            "L2.W[:, :] = [1, -1]\nL2.b[:] = [0]")
grid = [[-1, 0, 2]] * 2
assert same_function(flip(net, "L1", 0), net, grid)
# relu is not odd: refused.
relu = parse("arch 2-2-1 relu linear\nL1.W[:, :] = [1, 2, 3, 4]\nL2.W[:, :] = [1, -1]")
try:
    flip(relu, "L1", 0)
    raise AssertionError("a relu unit was flipped")
except Refused:
    pass
