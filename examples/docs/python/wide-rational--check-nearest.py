import struct

from fastwsp.ground.wide import WideRational, check_nearest


def next_bits(x):
    # the float whose bits are one more than those of x
    (bits,) = struct.unpack("<Q", struct.pack("<d", x))
    return struct.unpack("<d", struct.pack("<Q", bits + 1))[0]


third = WideRational.parse("1/3", 64)
x = third.nearest_f64()
assert check_nearest(third, x)
assert not check_nearest(third, next_bits(x))
assert not check_nearest(third, -x) and not check_nearest(third, float("nan"))
