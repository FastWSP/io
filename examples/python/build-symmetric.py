from fastwsp.make.build import compile_symmetric, parity
from fastwsp.ground.net import forward
from fastwsp.ground.text import render

# majority of three bits: f(s) for s = 0, 1, 2, 3 bits on
net = compile_symmetric([0, 0, 1, 1])
print(render(net))
for x in [(0, 0, 0), (0, 1, 0), (1, 0, 1), (1, 1, 1)]:
    print(*x, "->", forward(net, list(x))[0])
print("[0, 1, 0, 1] is parity(3):", compile_symmetric([0, 1, 0, 1]) == parity(3))
