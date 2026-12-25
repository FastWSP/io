from fastwsp import OutsideDomain
from fastwsp.ground.align import common_runs

first = "a b c d e f g".split(" ")
second = "x c d e f y".split(" ")
most = 2**64 - 1
# One shared run of four words, at 2 of the first and 1 of the second.
assert common_runs(first, second, 4, most).runs == [(2, 1, 4)]
assert common_runs(first, second, 5, most).count == 0
# One token against one token is four cells.
common_runs(["a"], ["a"], 1, 4)
try:
    common_runs(["a"], ["a"], 1, 3)
    raise AssertionError("four cells were taken under three")
except OutsideDomain:
    pass
