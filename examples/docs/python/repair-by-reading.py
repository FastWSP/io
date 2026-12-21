from fastwsp.know.read import RuleList
from fastwsp.make.build import compile_rules
from fastwsp.make.fault import plant
from fastwsp.search.repair import from_reading, invisible

spec = RuleList("if x0 >= 5: 1\nelif x0 + x1 >= 7: 2\nelse: 0", 2, 3)
domain = [list(range(10))] * 2
healthy = compile_rules(spec.rules, 0, 3, domain, "weighted")
# A cycle of three outputs: no one transposition undoes it.
cycled = plant(plant(healthy, "swapped_outputs", rows=(0, 1)),
               "swapped_outputs", rows=(1, 2))
assert invisible(cycled, spec, domain)[0] is None
repaired, _ = from_reading(cycled, spec, domain)
assert repaired is not None, "a repair"
assert repaired == healthy
