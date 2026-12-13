from fastwsp.law.table import SupportFold, support
from fastwsp.make.data import from_rule, split

d5 = from_rule("D5")
s = split(d5, 20261204)
places, reached = support(d5.reference, d5.domain, [s.aim, s.select, s.report])
print("situations:", len(places), "| the aim part reaches", reached)
for i, part in enumerate(["aim", "select", "report"]):
    points = sum(counts[i] for _, _, counts in places)
    on = sum(counts[i] > 0 for _, _, counts in places)
    print(f"  {part}: {points} points on {on} situations")
print("answered from no data:", sum(counts[0] == 0 for _, _, counts in places), "situations")

# as a fold the caller holds: each part's points pass through, and only where they lie stays
fold = SupportFold(d5.reference, d5.domain, 3)
for i, part in enumerate([s.aim, s.select, s.report]):
    fold.add_all(part, i)
same = "yes" if fold.result() == (places, reached) else "no"
print(f"as a fold, over {fold.seen} points, the same: {same}")
