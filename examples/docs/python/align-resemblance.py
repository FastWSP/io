from fractions import Fraction

from fastwsp import OutsideDomain
from fastwsp.ground.align import overlap

words = "a rose is a rose is a rose".split(" ")
value = overlap(words, words, 4, 2**64 - 1)
# Five windows of four words, three of them different.
assert (value.first_windows, value.first_distinct, value.pairs) == (5, 3, 9)
assert value.resemblance() == Fraction(1, 1)
# One token against one: two windows of width 1, two tokens to read.
overlap(["a"], ["a"], 1, 2)
try:
    overlap(["a"], ["a"], 1, 1)
    raise AssertionError("two tokens were read under one")
except OutsideDomain:
    pass
