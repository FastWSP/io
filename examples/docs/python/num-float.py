from fastwsp.ground.num import float_error
from fastwsp.ground.text import parse

net = parse("arch 1-1 linear\nL1.W[:, :] = [1/3]\nL1.b[:] = [1/7]")
domain = [[0, 1, 2]]
bound = float_error(net, domain)
assert 0.0 < bound < 1e-12
