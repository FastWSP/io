from fastwsp import Refused
from fastwsp.know.shrink import drop_unheard_input
from fastwsp.make.build import xor
from fastwsp.make.grow import add_silent_input

more = add_silent_input(xor())
assert drop_unheard_input(more, 2) == xor()
# Input 0 is heard: refused.
try:
    drop_unheard_input(xor(), 0)
    raise AssertionError("a heard input was dropped")
except Refused:
    pass
