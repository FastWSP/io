from fastwsp.ground.net import forward
from fastwsp.make.build import parity

p = parity(4)
assert p.widths == [4, 4, 1]
assert forward(p, [1, 0, 1, 1]) == [1]
assert forward(p, [1, 0, 0, 1]) == [0]
