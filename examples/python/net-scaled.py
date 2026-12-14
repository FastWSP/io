from fractions import Fraction as F

from fastwsp.ground.net import forward, scaled
from fastwsp.ground.text import parse, render

net = parse("""arch 2-2-1 relu linear
L1.W[:, :] = [1/2, 1/3, -1/4, 1]
L1.b[:] = [0, 1/6]
L2.W[:, :] = [2/3, 1/5]""")
domain = [[0, F(1, 2), 1, F(3, 2), 2], [0, 1, 2, 3]]

s = scaled(net, domain)
print("C", s.scale, "| D", s.input_scale, "| bound", s.bound, "|", "exact in f64" if s.exact else "not exact in f64")
print(render(s.network))

# the whole network at D x gives C times the outputs, and f64 gives the outputs exactly
for x in ([F(1, 2), 3], [2, 1], [F(3, 2), 0]):
    y = forward(net, x)
    at = [v * s.input_scale for v in x]
    print(*x, "->", *y, "| whole at", *at, "->", *forward(s.network, at),
          "=", s.scale, "*", *y, "| f64 ->", *s.forward(x))

# past the bound, the float path is refused
far = scaled(net, [[0, 10**16], [0, 1]])
print("bound", far.bound, "|", "exact in f64" if far.exact else "not exact in f64")
try:
    far.forward([10**16, 1])
except Exception as e:
    print(type(e).__name__, e)
try:
    scaled(parse("arch 1-1-1 tanh linear\nL1.W[:, :] = [1]\nL2.W[:, :] = [1]"), [[0, 1]])
except Exception as e:
    print(type(e).__name__, e)
