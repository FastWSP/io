from fractions import Fraction
from fastwsp.make.build import step
from fastwsp.ground.net import forward
from fastwsp.ground.text import render

net = step([2, -1], 3)
print(render(net))
for x, y in [(2, 1), (1, 0), (Fraction(7, 4), 1)]:
    print(f"2*{x} - {y} >= 3 ->", forward(net, [x, y])[0])

try:
    step([Fraction(1, 2)], 1)
except Exception as e:
    print(type(e).__name__, e)
