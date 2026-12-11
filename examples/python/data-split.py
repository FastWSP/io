from fastwsp.make.data import from_rule, split

d5 = from_rule("D5")
s = split(d5, 20261204)
print("D5 split:", s.split)
for part, points in [("aim", s.aim), ("select", s.select), ("report", s.report)]:
    counts = [f"{c} {sum(y == i for _, y in points)}" for i, c in enumerate(d5.classes)]
    print(f"  {part} {len(points)}: {', '.join(counts)}")

s = split(from_rule("D3"), 20261204)
print("D3 split:", s.split, f"(aim {len(s.aim)}, select {len(s.select)}, report {len(s.report)})")
