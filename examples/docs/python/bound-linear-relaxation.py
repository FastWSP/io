from fastwsp.know.bound import interval, linear
from fastwsp.make.build import xor

unit_box = [(0, 1), (0, 1)]
lo, hi = linear(xor(), unit_box)[0]
wide_lo, wide_hi = interval(xor(), unit_box)[0]
# Inside the interval bounds, and still around xor's true range [0, 1].
assert wide_lo <= lo <= 0 and 1 <= hi <= wide_hi
assert (lo, hi) != (wide_lo, wide_hi)
