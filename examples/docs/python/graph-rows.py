from fractions import Fraction
from fastwsp.ground.graph import Rows

# Three nodes: 0 points to 1 twice as strongly as to 2; 1 points back to 0; 2 points nowhere.
rows = Rows(3, [(0, 1, 2), (0, 2, 1), (1, 0, 5)])
assert (rows.nodes, rows.edges) == (3, 3)
assert rows.total(0) == 3
assert rows.share(0, 1) == Fraction(2, 3)
assert rows.share(1, 0) == 1
assert rows.total(2) == 0  # a row of no weight: what reaches 2 goes no further

# Exact weights: each row is scaled by the least common multiple of its denominators.
half = Fraction(1, 2)
same = Rows.from_weights(3, [(0, 1, 1), (0, 2, half), (1, 0, 1)])
assert same.share(0, 1) == Fraction(2, 3)
