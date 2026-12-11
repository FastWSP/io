from fastwsp.ground.net import forward
from fastwsp.ground.text import parse, render
from fastwsp.law.sym import flip

net = parse("""arch 2-2-1 tanh linear
L1.W[:, :] = [1, -1, 1/2, 1]
L1.b[:] = [0, -1]
L2.W[:, :] = [2, 3]""")
flipped = flip(net, "L1", 1)
print(render(flipped))
print("before", *forward(net, [3, 2], "float"), "after", *forward(flipped, [3, 2], "float"))

try:
    flip(parse("arch 1-1-1 relu linear\nL1.W[0, 0] = 1"), "L1", 0)
except Exception as e:
    print(type(e).__name__, e)
