from fastwsp.know.read import grade, RuleList
from fastwsp.make.build import compile_rules
from fastwsp.make.fault import plant
from fastwsp.search.repair import visible

spec = RuleList("if x0 >= 5: 1\nelif x0 + x1 >= 7: 2\nelse: 0", 2, 3)
domain = [list(range(10))] * 2
healthy = compile_rules(spec.rules, 0, 3, domain, "weighted")
hot = plant(healthy, "hot_unit", unit=1)
assert grade(spec, hot, domain)[0] < 1
repaired, change = visible(hot, spec, domain)
assert repaired is not None, "a repair"
assert grade(spec, repaired, domain)[0] == 1
assert change[0] == "program"
