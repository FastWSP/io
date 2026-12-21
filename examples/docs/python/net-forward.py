from fastwsp.ground.net import forward
from fastwsp.ground.text import parse

xor = parse("arch 2-2-1 relu linear\nL1.W[:, :] = [1, 1, 1, 1]\nL1.b[:] = [0, -1]\n"
            "L2.W[:, :] = [1, -2]\nL2.b[:] = [0]")
for a, b, want in [(0, 0, 0), (0, 1, 1), (1, 0, 1), (1, 1, 0)]:
    assert forward(xor, [a, b]) == [want]
