from fastwsp.know.read import by_structure, RuleList
from fastwsp.law.sym import permute, rescale
from fastwsp.make.build import compile_rules

rules = RuleList("if x0 >= 5: 1\nelif x0 + x1 >= 7: 2\nelse: 0", 2, 3)
domain = [list(range(10))] * 2
net = compile_rules(rules.rules, 0, 3, domain, "weighted")
# Moved and rescaled hidden units read the same.
moved = rescale(permute(net, "L1", [3, 2, 1, 0]), "L1", 0, 7)
assert by_structure(moved) == rules
