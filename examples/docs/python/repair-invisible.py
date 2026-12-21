from fastwsp.know.read import RuleList
from fastwsp.make.build import compile_rules
from fastwsp.make.fault import is_invisible, plant
from fastwsp.search.repair import invisible

spec = RuleList("if x0 >= 5: 1\nelif x0 + x1 >= 7: 2\nelse: 0", 2, 3)
domain = [list(range(10))] * 2
healthy = compile_rules(spec.rules, 0, 3, domain, "weighted")
swapped = plant(healthy, "swapped_outputs", rows=(0, 2))
assert is_invisible(swapped, healthy)
repaired, change = invisible(swapped, spec, domain)
assert repaired is not None, "a repair"
assert repaired == healthy
assert change == ("outputs", [2, 1, 0])
