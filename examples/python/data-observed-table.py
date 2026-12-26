from fastwsp.ground.net import decide
from fastwsp.make.data import from_points, split_given


def listed(inputs):
    return ", ".join(" ".join(map(str, x)) for x in inputs)


classes = ["no", "yes"]
points = [([0], 0), ([0], 1), ([0], 0), ([1], 1), ([1], 1), ([3], 0)]
o = from_points([[0, 1, 2, 3]], classes, points)
print("ceiling:", o.ceiling, "| seen in two classes:", listed(o.conflicts))
lookup = [f"{v} {classes[decide(o.table.reference, [v])]}" for v in range(4)]
print("the majority lookup:", ", ".join(lookup))

g = split_given(o.table, [([1], 1), ([2], 0)], 20261204, 1)
s = g.split
print(f"aim {len(s.aim)}, select {len(s.select)}, report {len(s.report)}; "
      f"shared with the table: {listed(g.shared)}")
