import math
from fastwsp import Refused
from fastwsp.ground.net import forward
from fastwsp.make.build import soft_step

s = soft_step(0, 4)
y = forward(s, [1], mode="float")
# 1 − tanh(4) lies between e^−8 and 2 e^−8.
assert math.exp(-8) < 1.0 - y[0] < 2.0 * math.exp(-8)
try:
    forward(s, [1])  # exact mode refuses tanh
    raise AssertionError("exact mode ran tanh")
except Refused:
    pass
