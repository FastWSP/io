from fastwsp.make.data import from_rule
from fastwsp.know.bound import interval

t = from_rule("D5")
cube = [(0, 7)] * 3
for name, (lo, hi) in zip(t.classes, interval(t.reference, cube)):
    print(f"{name} in [{lo}, {hi}]")

point = [(1, 1), (7, 7), (0, 0)]
print("fuel 1, load 7, dist 0:", *[f"[{lo}, {hi}]" for lo, hi in interval(t.reference, point)])
