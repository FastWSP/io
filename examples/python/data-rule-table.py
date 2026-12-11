from fastwsp.make.data import from_rule
from fastwsp.ground.net import decide

d5 = from_rule("D5")
d1 = from_rule("D1", 20261204)
own = from_rule([([([1, 1], ">=", 5)], 1)], default=0, actions=2, domain=[range(4), range(4)])
for t in [d5, d1, own]:
    right = sum(decide(t.reference, x) == y for x, y in t.points)
    print(f"{t.name}: {', '.join(t.features)} -> {', '.join(t.classes)}")
    print(f"  reference right on {right} of {len(t.points)}")
print("D1 with seed 20261204 says yes from x =", next(x[0] for x, y in d1.points if y == 1))
