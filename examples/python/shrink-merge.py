from fastwsp.ground.text import parse, render
from fastwsp.ground.net import forward
from fastwsp.know.shrink import merge_duplicates

net = parse("""arch 1-2-1 relu linear
L1.W[:, :] = [1, 2]
L1.b[:] = [-1, -2]
L2.W[:, :] = [3, 1]""")
merged = merge_duplicates(net)
print(render(merged))
print("at x = 3:", *forward(net, [3]), "before,", *forward(merged, [3]), "after")
