from fastwsp import Refused
from fastwsp.law.table import same_function
from fastwsp.make.build import xor
from fastwsp.make.grow import add_identity_layer

bits = [[0, 1]] * 2
deeper = add_identity_layer(xor(), "L1", False)
assert deeper.widths == [2, 2, 2, 1]
assert same_function(deeper, xor(), bits)
# After a linear layer a plain relu identity would clip, and is refused.
try:
    add_identity_layer(xor(), "L2", False)
    raise AssertionError("a relu identity after a linear layer was taken")
except Refused:
    pass
assert add_identity_layer(xor(), "L2", True).widths == [2, 2, 1, 2, 1]
