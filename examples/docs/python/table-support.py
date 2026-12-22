from fractions import Fraction
from fastwsp.ground.text import parse
from fastwsp.law.table import support

net = parse("arch 1-1 linear\nL1.W[:, :] = [2]")
# each part's points come with a label, as a split gives them; the labels are not read
places, reached = support(net, [[0, 1, 2]], [[([0], 0), ([0], 0)], [([2], 0)]])
counts = [c for _, _, c in places]
assert counts == [[2, 0], [0, 0], [0, 1]]
assert reached == Fraction(1, 3)
