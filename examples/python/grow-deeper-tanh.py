from fractions import Fraction
from fastwsp.ground.net import forward
from fastwsp.ground.text import parse, render
from fastwsp.make.grow import add_near_identity_layer

net = parse("""arch 2-2-1 relu linear
L1.W[:, :] = [1, -1, -1, 1]
L1.b[:] = [0, 0]
L2.W[:, :] = [1, 1]
L2.b[:] = [0]""")
deeper = add_near_identity_layer(net, "L1", Fraction(1, 10))
print(render(deeper))
print("before at (3, 1):", forward(net, [3, 1])[0])
print(f"after at (3, 1): {forward(deeper, [3, 1], mode='float')[0]:.9f}")

try:
    forward(deeper, [3, 1])
except Exception as e:
    print(type(e).__name__, e)
