from fractions import Fraction
from fastwsp.ground.graph import Rows
from fastwsp.measure.rank import pagerank

# 0 points to 1 and 2 alike; each points back to 0, and 1 to 3 as well.
rows = Rows(4, [(0, 1, 1), (0, 2, 1), (1, 0, 1), (1, 3, 1), (2, 0, 1)])
from_0, d = [(0, 1)], Fraction(17, 20)
# 1 and 2 are reached alike, so their PageRanks are equal: one group, never split.
pr = pagerank(rows, from_0, d, 2, 1000)
assert pr.groups == [[0], [1, 2]]
assert not pr.decided
# 0 is proved first, and 3 last of all.
pr = pagerank(rows, from_0, d, 4, 1000)
assert pr.groups == [[0], [1, 2], [3]]
assert pr.estimate(3) + pr.radius < pr.estimate(2) - pr.radius
