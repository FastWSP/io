from fastwsp.ground.net import decide
from fastwsp.make.data import from_points, split_given

classes = ["no", "yes"]
points = [([0], 0), ([0], 1), ([0], 0), ([1], 1), ([1], 1), ([3], 0)]
o = from_points([[0, 1, 2, 3]], classes, points)
print("ceiling:", o.ceiling, "| seen in two classes:", ", ".join(" ".join(map(str, x)) for x in o.conflicts))
print("the majority lookup:", ", ".join(f"{v} {classes[decide(o.table.reference, [v])]}" for v in range(4)))

g = split_given(o.table, [([1], 1), ([2], 0)], 20261204, 1)
s = g.split
print(f"aim {len(s.aim)}, select {len(s.select)}, report {len(s.report)}; shared with the table:", ", ".join(" ".join(map(str, x)) for x in g.shared))
