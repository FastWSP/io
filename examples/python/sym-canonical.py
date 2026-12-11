from fastwsp.ground.text import parse, render
from fastwsp.law.sym import canonical, permute, rescale

net = parse("""arch 2-2-1 relu linear
L1.W[:, :] = [1/2, -1, 0, 2]
L1.b[:] = [0, -1]
L2.W[:, :] = [2, 3]""")
moved = rescale(permute(net, "L1", [1, 0]), "L1", 0, 3)
print("equal", net == moved)
print("same canonical form", canonical(net) == canonical(moved))
print(render(canonical(net)))
