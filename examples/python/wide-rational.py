import struct

from fastwsp import Refused
from fastwsp.ground.wide import WideInteger, WideRational, check_fraction, check_nearest


# what a refusal says, or that the thing was accepted
def refusal(run):
    try:
        run()
        return "accepted"
    except Refused as e:
        return f"{type(e).__name__}: {e}"


def wide(n):
    return WideInteger(n, 64)


def said(value):
    return str(value).lower()


# a whole number to a whole power, by repeated products
def power(base, n):
    value = wide(1)
    for _ in range(n):
        value = value * wide(base)
    return value


# a string of 40 lamps in series lights only when every lamp does, and each lights with a
# chance of 0.98, read as the fraction it is, in lowest terms
lamp = WideRational.parse("0.98", 64)
print(f"a lamp lights with a chance of {lamp}")
# the chance that the first 1, 2, … 40 of them all light, each exact
chances = [WideRational.parse("1", 64)]
for n in range(1, 41):
    chances.append(chances[n - 1] * lamp)
lit = chances[40]
top, bottom = lit.numerator, lit.denominator
sizes = f"{len(str(top))} digits over {len(str(bottom))}"
print(f"all 40 lit: a chance of {sizes}, {top.bits} and {bottom.bits} bits")
# its first six decimal places, by the division of two whole numbers
places = (top * wide(1000000)).div_rem(bottom).quotient
print(f"  its first six places: 0.{places}")
# a Rational holds two i128, and refuses what passes them
print(f"  as a Rational: {refusal(lambda: lit.to_rational())}")

# under a budget of 2 limbs a part, 22 lamps fit and the 23rd is refused; the words are
# the refusal's own and speak of evaluations; the number is the budget
narrow = chances[22].with_budget(2)
print(f"under 2 limbs: 22 lamps, {narrow.denominator.limbs} limbs")
print(f"  a 23rd lamp: {refusal(lambda: narrow * lamp)}")

# two chances that part in the fourth place, compared exactly: 40 lamps at 0.98 or 20 at
# 0.96, since 0.98 · 0.98 is 0.9604
dimmer = WideRational.parse("0.96", 64)
twenty = WideRational.parse("1", 64)
for _ in range(20):
    twenty = twenty * dimmer
print(f"40 at 0.98 likelier lit than 20 at 0.96: {said(lit > twenty)}")
# the 40th lamp's share: the chance for 40 over the chance for 39, back in lowest terms
print(f"the 40th lamp's share: {lit / chances[39]}")

# the checker multiplies and compares, and reduces nothing: the chance as written, 98^40
# over 100^40, is the fraction; over 100^39 it is not
written = power(98, 40)
held = said(check_fraction(written, power(100, 40), lit))
short = said(check_fraction(written, power(100, 39), lit))
print(f"checked as 98^40 over 100^40: {held}; over 100^39: {short}")

# the bytes are a line, the numerator's limbs and the denominator's; read takes a budget
data = lit.bytes()
read = WideRational.read(data, 64)
print(f"{len(data)} bytes, digest {lit.digest()[:16]}")
print(f"  read back the same: {said(read == lit)}")
print(f"  read under 3 limbs: {refusal(lambda: WideRational.read(data, 3))}")

# the float nearest to a fraction, a tie going to the even one: one division of whole
# numbers, and no float arithmetic on the way
near = lit.nearest_f64()
print(f"the nearest float to all 40 lit: {near}")
print(f"  to one lamp's chance: {lamp.nearest_f64()}")
# the float whose bits are one more than the nearest's
(bits,) = struct.unpack("<Q", struct.pack("<d", near))
above = struct.unpack("<d", struct.pack("<Q", bits + 1))[0]
# the checker sets the chance between the midpoints to the float's two neighbours, by the
# order of fractions: the float above is refused
fit, past = said(check_nearest(lit, near)), said(check_nearest(lit, above))
print(f"  checked: {fit}; the float above it: {past}")
