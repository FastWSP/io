from fastwsp.make.data import from_rule
from fastwsp.make.fault import plant
from fastwsp.know.read import RuleList, grade
from fastwsp.search.repair import invisible, invisible_candidates

t = from_rule("D5")
spec = RuleList.from_rules(t.rules, t.default, 3, 3)
swapped = plant(t.reference, "swapped_outputs", rows=(1, 2))
for net, (kind, order) in invisible_candidates(swapped):
    print(f"{kind} {order}: agreement {grade(spec, net, t.domain)[0]}")

faults = {
    "swapped_outputs": swapped,
    "mirrored_inputs": plant(t.reference, "mirrored_inputs", columns=(0, 2)),
    "hot_unit": plant(t.reference, "hot_unit", unit=3),
}
for name, faulty in faults.items():
    net, move = invisible(faulty, spec, t.domain)
    print(f"{name}:", "not repaired" if net is None else f"{move[0]} {move[1]}")
