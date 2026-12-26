from fractions import Fraction
from fastwsp.ground.num import log2_fixed

# the binary logarithm in fixed point, by integers alone:
# r <= floor(log2(x) * 2^f) <= r + 1, on every platform
f = 16
for x in [10, 8, Fraction(3, 4), Fraction(1, 1000), 2**100]:
    r = log2_fixed(x, f)
    exact = Fraction(r, 2**f)
    about = r / 2**f
    print(f"log2({x}) at {f} places: {r}, that is {exact} or about {about:.6f}")
# a power of two comes out exactly, at any number of places up to 48
print("log2(1/8) at 48 places:", log2_fixed(Fraction(1, 8), 48), "=", -3 * 2**48)
for x, places in [(0, 16), (5, 49)]:
    try:
        log2_fixed(x, places)
    except Exception as e:
        print(f"log2({x}) at {places} places:", type(e).__name__, e)
