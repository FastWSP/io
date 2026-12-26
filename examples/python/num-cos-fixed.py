from fractions import Fraction
from fastwsp.ground.num import cos_fixed

# a cosine in fixed point from whole numbers, by the integer square root:
# floor(|cos| * 2^f) with the dot's sign
a, b = [3, 4, 0], [4, 3, 12]
dot = sum(x * y for x, y in zip(a, b))
na = sum(x * x for x in a)
nb = sum(y * y for y in b)
for f in [8, 16, 62]:
    c = cos_fixed(dot, na, nb, f)
    exact = Fraction(c, 2**f)
    print(f"cos at {f} places: {c}, that is {exact}")
print("the real cosine is 24/65 =", f"{24 / 65:.12f}")
print("pointing apart:", cos_fixed(-dot, na, nb, 16))
for args in [(0, 0, 25, 16), (30, 25, 25, 16)]:
    try:
        cos_fixed(*args)
    except Exception as e:
        print("dot {}, norms {} and {}:".format(*args[:3]), type(e).__name__, e)
