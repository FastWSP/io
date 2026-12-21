from fastwsp.ground.gate import check
from fastwsp.ground.text import parse

xor = parse("arch 2-2-1 relu linear\nL1.W[:, :] = [1, 1, 1, 1]\nL1.b[:] = [0, -1]\n"
            "L2.W[:, :] = [1, -2]\nL2.b[:] = [0]")
# 2 inputs, 1 output and 9 weights and biases: every gate passes.
assert check(xor, 2, 1, 9) == []
assert check(xor, 2, 1, 8) == ["size"]
assert check(xor, 3, 1, 9) == ["shape"]
