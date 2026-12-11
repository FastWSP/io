from fastwsp.make.data import from_rule
from fastwsp.know.bound import interval, linear

t = from_rule("D5")
cube = [(0, 7)] * 3
for name, (a, b), (c, d) in zip(t.classes, interval(t.reference, cube), linear(t.reference, cube)):
    print(f"{name}: interval [{a}, {b}], linear [{c}, {d}]")
