from fastwsp.ground.net import Address
from fastwsp.ground.text import parse

net = parse("""arch 2-2-1 relu linear
L1.W[:, :] = [1, -1, 1/2, 3]
L1.b[:] = [0, -2]
L2.W[:, :] = [2, -1]""")
print("widths", *net.widths)
print("acts", *net.acts)
print("names", *net.names)
print(Address("L1", 1, 0), "=", net.get(Address("L1", 1, 0)))
print(Address("L1", 1), "=", net.get(Address("L1", 1)))
print("weights", *net.weights())
