from fastwsp.ground.text import parse, render
from fastwsp.law.table import same_function
from fastwsp.make.grow import add_identity_layer

net = parse("""arch 2-2-1 relu linear
L1.W[:, :] = [1, -1, -1, 1]
L1.b[:] = [0, 0]
L2.W[:, :] = [1, 1]
L2.b[:] = [0]""")
plain = add_identity_layer(net, "L1")
paired = add_identity_layer(net, "L2", paired=True)
print(render(plain))
print("paired after L2:", *paired.names, paired.widths)
domain = [range(-3, 4), range(-3, 4)]
print("same function:", same_function(net, plain, domain), same_function(net, paired, domain))

try:
    add_identity_layer(net, "L2")
except Exception as e:
    print(type(e).__name__, e)
