import sys

from fastwsp import Overflow
from fastwsp.ground.wide import WideRational

huge = WideRational.parse(str(2**128 - 1), 64) * WideRational.parse("9" * 300, 64)


def refused(rounding, *edge):
    try:
        huge.to_f64(rounding, *edge)
    except Overflow:
        return True
    return False


assert refused("floor", "refuse")
assert huge.to_f64("floor", "extended") == sys.float_info.max
assert huge.to_f64("ceiling", "extended") == float("inf")
assert huge.to_f64("ceiling", "largest") == sys.float_info.max
# An edge is a word here, and one left out is "refuse".
assert refused("floor")
