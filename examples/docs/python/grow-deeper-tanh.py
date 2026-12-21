from fractions import Fraction
from fastwsp.ground.net import forward
from fastwsp.make.build import xor
from fastwsp.make.grow import add_near_identity_layer

deeper = add_near_identity_layer(xor(), "L1", Fraction(1, 100))
assert deeper.widths == [2, 2, 2, 1]
y = forward(deeper, [1, 0], mode="float")
assert abs(y[0] - 1.0) < 1e-3  # near, not equal: tanh has no exact identity
