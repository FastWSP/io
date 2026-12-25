from fastwsp import Refused
from fastwsp.ground.wide import divide_digits

# 4096 by 257 in base 16: 15, remainder 241, after one correction and one add-back.
d = divide_digits([0, 0, 0, 1], [1, 0, 1], 4)
assert (d.quotient, d.remainder) == ([15], [1, 15])
assert (d.corrections, d.add_backs) == (1, 1)
# The same step on 64-bit digits.
d = divide_digits([3, 0, 1 << 63], [1, 0, 1 << 61], 64)
assert (d.quotient, d.remainder, d.add_backs) == ([3], [0, 0, 1 << 61], 1)
try:
    divide_digits([4], [1], 2)
    raise AssertionError("a digit of 4 was taken in base 4")
except Refused:
    pass
