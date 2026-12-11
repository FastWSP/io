from fastwsp.ground.net import forward
from fastwsp.ground.text import parse, render
from fastwsp.law.sym import rescale

net = parse("""arch 2-2-1 relu linear
L1.W[:, :] = [1, -1, 0, 1]
L1.b[:] = [0, -1]
L2.W[:, :] = [2, 3]""")
scaled = rescale(net, "L1", 0, 2)
print(render(scaled))
print("before", *forward(net, [3, 2]), "after", *forward(scaled, [3, 2]))

try:
    rescale(net, "L1", 0, -1)
except Exception as e:
    print(type(e).__name__, e)
