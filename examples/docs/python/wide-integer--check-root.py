from fastwsp import Refused
from fastwsp.ground.wide import Root, WideInteger, check_root


def w(n):
    return WideInteger(n, 64)


assert check_root(w(17), Root(w(4), w(1)))
# 3² + 8 is 17, but the claim is false: a remainder above twice the root is not the floor's.
assert not check_root(w(17), Root(w(3), w(8)))
try:
    check_root(w(-1), Root(w(0), w(0)))
    raise AssertionError("the root of a number below zero was checked")
except Refused:
    pass
