from fastwsp.ground.num import Rational

a, b = Rational.parse("0.1"), Rational.parse("0.2")
print("float", 0.1 + 0.2, 0.1 + 0.2 == 0.3)
print("exact", a + b, a + b == Rational.parse("0.3"))
r = Rational(6, -4)
print("6/-4 is", r, "numerator", r.numerator, "denominator", r.denominator)

try:
    a / 0
except Exception as e:
    print(type(e).__name__, e)
