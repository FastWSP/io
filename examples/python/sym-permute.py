from fastwsp.ground.net import forward
from fastwsp.ground.text import parse, render
from fastwsp.law.sym import permute

net = parse("""arch 2-2-1 relu linear
L1.W[:, :] = [1, -1, 0, 1]
L1.b[:] = [0, -1]
L2.W[:, :] = [2, 3]""")
swapped = permute(net, "L1", [1, 0])
print(render(swapped))
print("before", *forward(net, [3, 2]), "after", *forward(swapped, [3, 2]))
