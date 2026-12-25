import struct
import sys

from fastwsp import Refused
from fastwsp.ground.num import Rational
from fastwsp.ground.wide import WideRational, check_enclosure, check_f64, check_f64_exact
from fastwsp.ground.wide import check_nearest_exact, f64_of, nearest_f64_of


# what a refusal says, or that the thing was accepted
def refusal(run):
    try:
        run()
        return "accepted"
    except Refused as e:
        return f"{type(e).__name__}: {e}"


def said(value):
    return str(value).lower()


# a float's 64 bits, as one whole number and in hex
def bits(x):
    return struct.unpack("<Q", struct.pack("<d", x))[0]


def hex_of(x):
    return f"{bits(x):016x}"


def whole(n):
    return WideRational.parse(str(n), 64)


# the product of a fraction and the whole numbers from one to another
def times(value, start, end):
    product = value * whole(1)
    for k in range(start, end + 1):
        product = product * whole(k)
    return product


# the four directions, by name
DIRECTIONS = ["nearest_even", "floor", "ceiling", "towards_zero"]

# a lamp lights with a chance of 0.98, and a string of 40 in series lights only when every
# lamp does: the chance is an exact fraction, and each direction gives a float near it
lamp = WideRational.parse("0.98", 64)
lit = whole(1)
for _ in range(40):
    lit = lit * lamp
print(f"a lamp lights with a chance of {lamp}; all 40 lit, as a float:")
for d in DIRECTIONS:
    print(f"  {d}: {lit.to_f64(d)}")
# the two floats either side of it, the floor's and the ceiling's, one step apart in bits
lo, hi = lit.enclose_f64()
print(f"  between {hex_of(lo)} and {hex_of(hi)}")
# the checkers read a claim by its bits and decide it apart from the method: the two ends
# pass, swapped they do not, and the floor's float is not the nearest
held = said(check_enclosure(lit, lo, hi))
swapped = said(check_enclosure(lit, hi, lo))
nearest = said(check_f64(lit, lo, "nearest_even"))
print(f"  checked: {held}; swapped: {swapped}; the floor's as the nearest: {nearest}")

# the float 0.98 is not the chance 0.98: read from its bits, it is the fraction it is, a
# little below the lamp's
written = WideRational.from_f64(0.98, 64)
print(f"the float 0.98 is {written}, below 49/50: {said(written < lamp)}")
down, up = lamp.enclose_f64()
print(f"  49/50 lies between {down} and {up}")
# a claim given by its value: the float's is the floor of 49/50 and the nearest to it, and
# 49/50 itself is no float's value
as_floor = said(check_f64_exact(lamp, written, "floor"))
as_nearest = said(check_nearest_exact(lamp, written))
itself = said(check_nearest_exact(lamp, lamp))
print(f"  as the floor: {as_floor}; as the nearest: {as_nearest}; 49/50: {itself}")

# a Rational holds the chance for up to 22 lamps, and its own float is within three units
# of the last place: where it is not the nearest, how many units from it
step = Rational(49, 50)
r = Rational(1, 1)
off = []
for n in range(1, 23):
    r = r * step
    units = bits(float(r)) - bits(nearest_f64_of(r))
    if units != 0:
        off.append(f"{n} lamps {units:+d}")
print(f"a Rational's own float, in units from the nearest: {', '.join(off)}")
own, near, floor = float(r), f64_of(r, "nearest_even"), f64_of(r, "floor")
print(f"  for 22: its own {own}, the nearest {near}, the floor {floor}")

# the orders of 171 lamps along the string, 171!, pass the largest float, and the nearest
# is refused; the edge says what to give instead
orders = times(whole(1), 2, 171)
print(f"the orders of 171 lamps, to nearest: {refusal(lambda: orders.to_f64())}")
# extended, the floats run on to infinity: down it is the largest float, up it is +∞
below, above = orders.to_f64("floor", "extended"), orders.to_f64("ceiling", "extended")
print(f"  extended: the floor {hex_of(below)}, the ceiling {hex_of(above)}")
# largest gives the largest float in every direction, the ceiling's below the value
saturated = all(orders.to_f64(d, "largest") == sys.float_info.max for d in DIRECTIONS)
print(f"  largest, the largest float in all four directions: {said(saturated)}")
# an enclosure holds the value, so extended it ends at +∞, and largest is refused
first, last = orders.enclose_f64("extended")
print(f"  enclosed, extended: {hex_of(first)} to {hex_of(last)}")
print(f"  enclosed, largest: {refusal(lambda: orders.enclose_f64('largest'))}")

# the chance that a shuffle of 200 lamps comes out in one order, 1/200!, is below the
# least float: to nearest it is 0, and its enclosure holds it above 0
shuffles = times(orders, 172, 200)
once = whole(1) / shuffles
print(f"one order of 200 lamps in a shuffle, to nearest: {hex_of(once.to_f64())}")
none, least = once.enclose_f64()
print(f"  enclosed: {hex_of(none)} to {hex_of(least)}")
# the least float read exactly is one over 2^1074, a denominator of 17 limbs, and 16 are
# refused; the words are the refusal's own and speak of evaluations
exact = WideRational.from_f64(least, 17)
size = f"{exact.denominator.bits} bits in {exact.denominator.limbs} limbs"
print(f"  the least float is {exact.numerator}/2^1074, {size}")
print(f"  under 16 limbs: {refusal(lambda: WideRational.from_f64(least, 16))}")
# a claim of 0 as the ceiling does not pass, and the least float does
zero, smallest = said(check_f64(once, 0.0, "ceiling")), said(check_f64(once, least, "ceiling"))
print(f"  0 claimed as the ceiling: {zero}; the least float: {smallest}")
