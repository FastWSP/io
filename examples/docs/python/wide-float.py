import struct

from fastwsp.ground.wide import WideRational


def bits_of(x):
    # the bits of a float, as one whole number
    return struct.unpack("<Q", struct.pack("<d", x))[0]


third = WideRational.parse("-1/3", 64)


def bits(rounding):
    return bits_of(third.to_f64(rounding, "refuse"))


assert bits("floor") == 0xBFD5_5555_5555_5556
assert bits("ceiling") == 0xBFD5_5555_5555_5555
assert bits("towards_zero") == bits("ceiling")
# A direction is a word here, and one left out is "nearest_even".
assert third.to_f64() == third.to_f64("nearest_even")
