from fastwsp.ground.text import parse
from fastwsp.law.count import edit_size

a = parse("arch 2-1 linear\nL1.W[:, :] = [1, 2]\nL1.b[:] = [0]")
b = parse("arch 2-1 linear\nL1.W[:, :] = [1, 5]\nL1.b[:] = [-1]")
# One weight and one bias differ.
assert edit_size(a, b) == 2
assert edit_size(a, a) == 0
