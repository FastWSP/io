from fastwsp.ground.net import forward
from fastwsp.make.build import compile_symmetric

# The majority of 3 bits: f(s) for s = 0, 1, 2, 3.
majority = compile_symmetric([0, 0, 1, 1])
assert majority.widths == [3, 3, 1]
assert forward(majority, [1, 0, 1]) == [1]
assert forward(majority, [0, 0, 1]) == [0]
