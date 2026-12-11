from fastwsp.make.data import from_rule
from fastwsp.make.fault import plant
from fastwsp.know.read import RuleList, grade
from fastwsp.search.repair import visible

t = from_rule("D5")
spec = RuleList.from_rules(t.rules, t.default, 3, 3)
faults = {
    "hot_unit": plant(t.reference, "hot_unit", unit=3),
    "output_bias": plant(t.reference, "output_bias", row=0),
    "swapped_outputs": plant(t.reference, "swapped_outputs", rows=(1, 2)),
}
for name, faulty in faults.items():
    before = grade(spec, faulty, t.domain)[0]
    net, move = visible(faulty, spec, t.domain)
    if net is None:
        print(f"{name}: agreement {before}, not repaired")
    else:
        print(f"{name}: agreement {before} -> {grade(spec, net, t.domain)[0]}, by the program")
        print(move[1])
