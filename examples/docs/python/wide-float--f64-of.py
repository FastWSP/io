import struct

from fastwsp.ground.num import Rational
from fastwsp.ground.wide import f64_of


def bits_of(x):
    # the bits of a float, as one whole number
    return struct.unpack("<Q", struct.pack("<d", x))[0]


r = Rational(1_252_281_126_245_216_946_637, 9_938_239_455_012_149)
assert bits_of(f64_of(r, "nearest_even")) == 0x40FE_C365_5A94_83FB
assert bits_of(f64_of(r, "floor")) == 0x40FE_C365_5A94_83FA
# Rational's own float is within three units of the last place, here two away.
assert bits_of(float(r)) == 0x40FE_C365_5A94_83FD
