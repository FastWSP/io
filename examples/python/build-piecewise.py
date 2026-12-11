from fractions import Fraction
from fastwsp.make.build import curve
from fastwsp.ground.net import forward
from fastwsp.ground.text import render

net = curve([(0, 0), (1, 2), (3, 3)])
print(render(net))
for x in [-1, 0, Fraction(1, 2), 1, 2, 3, 4]:
    print(f"f({x}) =", forward(net, [x])[0])
