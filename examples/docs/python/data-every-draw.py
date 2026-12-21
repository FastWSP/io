from fastwsp import Refused
from fastwsp.make.data import check_every_draw

draws = check_every_draw("D1")
assert draws.count > 1
assert draws.compiler_exact  # the compiled list is right on every point of every draw
# D7 draws nothing, so it has no draws to check.
try:
    check_every_draw("D7")
    raise AssertionError("D7 had draws to check")
except Refused:
    pass
