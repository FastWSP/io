from fractions import Fraction

from fastwsp.ground.align import Overlap, overlap

first, second = list("ABCABBA"), list("CBABAC")
value = overlap(first, second, 2, 2**64 - 1)
assert value == Overlap(2, 7, 6, 5, 4, 2, 4)
assert value.resemblance() == Fraction(2, 7)
assert value.text() == (
    "overlap\nwidth 2\nfirst 7\nsecond 6\nfirst-distinct 5\nsecond-distinct 4\nshared 2\npairs 4\n"
)
assert value.check(first, second, 2**64 - 1) is None
