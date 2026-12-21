from fastwsp.ground.text import parse
from fastwsp.law.table import same_function

xor = parse("arch 2-2-1 relu linear\nL1.W[:, :] = [1, 1, 1, 1]\nL1.b[:] = [0, -1]\n"
            "L2.W[:, :] = [1, -2]\nL2.b[:] = [0]")
sum_ = parse("arch 2-1 linear\nL1.W[:, :] = [1, 1]\nL1.b[:] = [0]")
# On {0, 1}² they differ at (1, 1); on the points with one bit set they agree.
assert not same_function(xor, sum_, [[0, 1], [0, 1]])
assert same_function(xor, sum_, [[1], [0]])
