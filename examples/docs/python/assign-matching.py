from fastwsp import Refused
from fastwsp.ground.assign import matching, verify_matching

pairs = [(0, 0), (0, 1), (1, 0), (2, 0)]
m = matching(3, 3, pairs)
assert (m.size, m.cover_left, m.cover_right) == (2, (0,), (0,))
assert verify_matching(3, 3, pairs, m) == []
try:
    matching(1, 1, [(0, 1)])
    raise AssertionError("a right node outside its side was taken")
except Refused:
    pass
