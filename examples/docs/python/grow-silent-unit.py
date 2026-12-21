from fastwsp.law.table import same_function
from fastwsp.make.build import xor
from fastwsp.make.grow import add_silent_unit

bits = [[0, 1]] * 2
wider = add_silent_unit(xor(), "L1", [5, -7], 3)
assert wider.widths == [2, 3, 1]
assert same_function(wider, xor(), bits)
