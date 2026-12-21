from fastwsp.know.shrink import drop_unheard
from fastwsp.make.build import xor
from fastwsp.make.grow import add_silent_unit

wider = add_silent_unit(xor(), "L1", [5, -7], 3)
assert drop_unheard(wider) == xor()
