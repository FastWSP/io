from fastwsp.measure.stat import choose, split_gain

# Eleven items split two ways: 4^4 · 3^3 and 3^3 · 2^2 · 2^2 · 2^2 · 2^2 are both 6,912, so
# the two gains are equal exactly, and both are chosen.
a = split_gain([4, 3, 1, 1, 1, 1])
b = split_gain([3, 2, 2, 2, 2])
assert a.order(b) == 0
assert choose([a, b]).best == [0, 1]
assert split_gain([11]).is_zero
