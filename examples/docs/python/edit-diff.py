from fastwsp.ground.edit import apply, diff
from fastwsp.ground.text import parse

a = parse("arch 2-1 linear\nL1.W[:, :] = [1, 2]\nL1.b[:] = [0]")
b = parse("arch 2-1 linear\nL1.W[:, :] = [1, 5]\nL1.b[:] = [-1]")
d = diff(a, b)
assert len(d) == 2
assert apply(a, d) == b
