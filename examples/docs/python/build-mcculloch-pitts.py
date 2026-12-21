from fastwsp.ground.net import forward
from fastwsp.make.build import conj

and3 = conj(3)
assert and3.widths == [3, 1, 1]
assert forward(and3, [1, 1, 1]) == [1]
assert forward(and3, [1, 0, 1]) == [0]
