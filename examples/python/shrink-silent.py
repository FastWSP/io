from fastwsp.ground.text import parse, render
from fastwsp.know.shrink import drop_unheard

net = parse("""arch 1-2-2-1 relu relu linear
L1.W[:, :] = [1, -1]
L2.W[:, :] = [1, 0, 0, 1]
L3.W[:, :] = [2, 0]""")
shrunk = drop_unheard(net)
print("widths", net.widths, "->", shrunk.widths)
print(render(shrunk))
