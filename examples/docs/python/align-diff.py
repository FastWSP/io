from fastwsp import Refused
from fastwsp.ground.align import common_length

first = list("ABCABBA")
second = list("CBABAC")
assert common_length(first, second, 56) == 4
try:
    common_length([], [], 0)
    raise AssertionError("a table of one cell was taken under none")
except Refused:
    pass
