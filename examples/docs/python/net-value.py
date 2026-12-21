from fastwsp.ground.text import parse, render

xor = parse("arch 2-2-1 relu linear\nL1.W[:, :] = [1, 1, 1, 1]\nL1.b[:] = [0, -1]\n"
            "L2.W[:, :] = [1, -2]\nL2.b[:] = [0]")
assert xor.widths == [2, 2, 1]
# Its text reads back as the same network.
assert parse(render(xor)) == xor
