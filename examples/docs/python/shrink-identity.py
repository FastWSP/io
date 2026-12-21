from fastwsp.know.shrink import drop_identity_layers
from fastwsp.make.build import xor
from fastwsp.make.grow import add_identity_layer

deeper = add_identity_layer(add_identity_layer(xor(), "L1", False), "L2", True)
assert deeper.widths == [2, 2, 2, 1, 2, 1]
assert drop_identity_layers(deeper) == xor()
