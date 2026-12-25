from fractions import Fraction

from fastwsp.measure.stat import block_test, verify_block_test

# Three pairs, each pair's two units exchangeable: 2·2·2 = 8 arrangements, all taken.
values = [5, 3, 4, 1, 6, 2]
weights = [1, -1, 1, -1, 1, -1]
test = block_test(values, weights, [2, 2, 2], "upper", 100, 1, "example")
assert test.exact
assert (test.observed, test.extreme, test.arrangements) == (9, 0, 7)
assert test.p == Fraction(1, 8)
assert verify_block_test(values, weights, test) == []
