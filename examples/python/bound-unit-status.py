from fastwsp.make.data import from_rule
from fastwsp.know.bound import unit_status

t = from_rule("D5")
for label, cube in [("fuel 0..7", [(0, 7)] * 3), ("fuel 0..1", [(0, 1), (0, 7), (0, 7)])]:
    print(label + ", load 0..7, dist 0..7")
    for name, units in zip(t.reference.names, unit_status(t.reference, cube)):
        print(f"  {name}:", " ".join(units) if units else "not relu")
