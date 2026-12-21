from fastwsp.make.data import from_rule, relabel_twin

d7 = from_rule("D7")
twin = relabel_twin(d7)
a, b = d7.points, twin.points
classes = len(d7.classes)
# Every label moves up by one, and the classes are renamed to match.
assert all(x == u and v == (y + 1) % classes for (x, y), (u, v) in zip(a, b))
assert twin.classes[1] == d7.classes[0]
