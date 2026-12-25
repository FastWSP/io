from fastwsp import Refused
from fastwsp.ground.wide import Division, WideInteger, check_division


def w(n):
    return WideInteger(n, 64)


assert check_division(w(-7), w(2), Division(w(-4), w(1)))
# −7 = −3·2 − 1 holds as arithmetic, and is refused: a remainder is never negative.
assert not check_division(w(-7), w(2), Division(w(-3), w(-1)))
try:
    check_division(w(1), w(0), Division(w(0), w(1)))
    raise AssertionError("a division by zero was checked")
except Refused:
    pass
