from fastwsp import Refused
from fastwsp.ground.assign import Matching

m = Matching(1, 1, [(0, 0)], [0], [])
assert (m.left, m.right, m.size) == (1, 1, 1)
assert (m.pairs, m.cover_left) == (((0, 0),), (0,))
assert m.cover_right == ()
assert len(m.bytes()) == 82
assert Matching.read(m.bytes()) == m
assert m.digest() == "9a28d9077b592ca83b0df749b5f9bb0830ad52f75c076e67695bbe4f986fc4a4"
try:
    Matching(2, 2, [(1, 0), (0, 1)], [], [])
    raise AssertionError("pairs out of order were taken")
except Refused:
    pass
