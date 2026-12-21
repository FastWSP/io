from fastwsp.ground.gate import spot_check
from fastwsp.ground.text import parse

xor = parse("arch 2-2-1 relu linear\nL1.W[:, :] = [1, 1, 1, 1]\nL1.b[:] = [0, -1]\n"
            "L2.W[:, :] = [1, -2]\nL2.b[:] = [0]")
cases = [
    ([0, 1], [1]),  # the stated outputs; an int would state the decision
    ([1, 1], [1]),
]
# The second statement is wrong about XOR, so the check names it.
assert spot_check(xor, cases) == [1]
