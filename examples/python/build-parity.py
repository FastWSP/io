from itertools import product
from fastwsp.make.build import parity
from fastwsp.ground.net import forward
from fastwsp.ground.text import render

net = parity(3)
print(render(net))
for x in product([0, 1], repeat=3):
    print(*x, "->", forward(net, list(x))[0])
