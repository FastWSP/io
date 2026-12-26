from fractions import Fraction
from fastwsp.ground.lp import maximize, verify

# a workshop makes chairs x and tables y: 3 and 2 a piece,
# wood for 4, labour for 6, room for 3 chairs
rows = [([1, 1], 4), ([1, 3], 6), ([1, 0], 3), ([-1, 0], 0), ([0, -1], 0)]
g = [3, 2]
show = lambda v: "[" + ", ".join(str(Fraction(x)) for x in v) + "]"

answer = maximize(rows, g)
tag, value, x, u = answer
print(f"{tag}: {value} at {show(x)}, multipliers {show(u)}")
print("its certificate checks:", "yes" if not verify(rows, g, answer) else "no")
# the multipliers price the rows: u · beta is the same maximum,
# so no point can do better
print("u . beta =", sum(Fraction(ui) * b for ui, (_, b) in zip(u, rows)))
claim = ("optimal", Fraction(12), x, u)
print("a better claim is refused:", "; ".join(verify(rows, g, claim)))

# drop the room for chairs and the floors: the profit grows without end,
# and the ray says which way
tag, x, ray = maximize([([1, 1], 4)], [1, 2])
print(f"{tag}: from {show(x)} along {show(ray)}")
# ask for more than 4 and less than 3 at once: the multipliers add the rows to 0 <= -1
tag, y = maximize([([1], 3), ([-1], -4)], [1])
print(f"{tag}: multipliers {show(y)}")
