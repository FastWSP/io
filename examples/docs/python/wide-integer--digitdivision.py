from fastwsp.ground.wide import divide_digits

# 2051 by 513 in base 16, digits least significant first: 3, remainder 512.
d = divide_digits([3, 0, 8], [1, 0, 2], 4)
assert (d.quotient, d.remainder) == ([3], [0, 0, 2])
assert (d.corrections, d.add_backs) == (0, 1)
