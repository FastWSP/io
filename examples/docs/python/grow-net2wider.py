from fastwsp.law.table import same_function
from fastwsp.make.build import xor
from fastwsp.make.grow import split_unit

bits = [[0, 1]] * 2
wider = split_unit(xor(), "L1", 1)
assert wider.widths == [2, 3, 1]
assert same_function(wider, xor(), bits)
