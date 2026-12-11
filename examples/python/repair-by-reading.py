from fastwsp.make.data import from_rule
from fastwsp.make.fault import plant
from fastwsp.know.read import RuleList, by_structure, grade
from fastwsp.search.repair import from_reading, invisible

t = from_rule("D5")
spec = RuleList.from_rules(t.rules, t.default, 3, 3)
cycle = plant(plant(t.reference, "swapped_outputs", rows=(0, 1)), "swapped_outputs", rows=(1, 2))
print(f"agreement {grade(spec, cycle, t.domain)[0]}, read as")
print(by_structure(cycle))

for name, repair in [("invisible", invisible), ("from_reading", from_reading)]:
    net, move = repair(cycle, spec, t.domain)
    print(f"{name}:", "not repaired" if net is None else f"{move[0]} {move[1]}")
