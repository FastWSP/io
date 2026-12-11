from fastwsp.ground.gate import spot_check
from fastwsp.ground.text import parse

# what AND should give at three inputs
cases = [([0, 0], [0]), ([1, 1], [1]), ([1, 0], [0])]
written = parse("arch 2-1-1 relu linear\nL1.W[:, :] = [1, 1]\nL1.b[:] = [-1]\nL2.W[:, :] = [1]")
print("wrong:", spot_check(written, cases))
no_bias = parse("arch 2-1-1 relu linear\nL1.W[:, :] = [1, 1]\nL2.W[:, :] = [1]")
print("wrong:", spot_check(no_bias, cases))
