from fastwsp import Refused
from fastwsp.ground.num import log2_fixed

# log₂ 8 = 3, so with 4 binary places it is 3 · 16.
assert log2_fixed(8, 4) == 48
# log₂ 3 = 1.58496…, and 1.58496… · 256 = 405.75…: the answer is 405, or one below.
r = log2_fixed(3, 8)
assert r in (404, 405)
try:
    log2_fixed(0, 8)
    raise AssertionError("a logarithm of 0 was given")
except Refused:
    pass
