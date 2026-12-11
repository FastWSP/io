from fastwsp.ground.net import forward
from fastwsp.ground.num import Interval, Rational
from fastwsp.ground.text import parse

tenth = Interval.of(Rational(1, 10))
print("1/10 in", tenth, tenth.contains(Rational(1, 10)))

net = parse("arch 2-1 linear\nL1.W[:, :] = [1/10, 1/5]")
print("exact", *forward(net, [1, 1]))
y = forward(net, [1, 1], "interval")[0]
print("interval", y, y.contains(Rational(3, 10)))
print("radius 1/100", *forward(net, [1, 1], "interval", Rational(1, 100)))
