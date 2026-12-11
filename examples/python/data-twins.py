from fastwsp.make.data import from_rule, relabel_twin, feature_twin
from fastwsp.ground.net import decide

d7 = from_rule("D7")
for t, x in [(d7, [5, 2]), (relabel_twin(d7), [5, 2]), (feature_twin(d7, 0, 1), [2, 5])]:
    right = sum(decide(t.reference, p) == y for p, y in t.points)
    print(f"{t.name}: {', '.join(t.features)} -> {', '.join(t.classes)}")
    print(f"  reference right on {right} of {len(t.points)}")
    print(f"  {t.features[0]} {x[0]}, {t.features[1]} {x[1]}: {t.classes[decide(t.reference, x)]}")
