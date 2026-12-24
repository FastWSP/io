from fastwsp import Refused
from fastwsp.ground.align import edit_distance

first = list("kitten")
second = list("sitting")
assert edit_distance(first, second, 56) == 3
try:
    edit_distance(first, second, 55)
    raise AssertionError("a table of 56 cells was taken under 55")
except Refused:
    pass
# Tokens are compared whole.
assert edit_distance(["ab", "c"], ["a", "bc"], 9) == 2
