from fractions import Fraction
from fastwsp.measure.stat import width, depth

q, k = Fraction(1, 5), 4
w = width(q, k)
print(f"width, {k} fresh candidates: {w}")
for rho in (Fraction(1, 10), Fraction(1, 5), Fraction(3, 10)):
    d = depth(q, rho, k)
    word = "above width" if d > w else "equal" if d == w else "below width"
    print(f"depth, 1 revised {k - 1} times, rho {rho}: {d}, {word}")
