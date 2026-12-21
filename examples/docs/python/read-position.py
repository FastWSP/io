from fastwsp.know.read import by_position, RuleList
from fastwsp.law.sym import permute
from fastwsp.make.build import compile_rules

rules = RuleList("if x0 >= 5: 1\nelif x0 + x1 >= 7: 2\nelse: 0", 2, 3)
domain = [list(range(10))] * 2
net = compile_rules(rules.rules, 0, 3, domain, "weighted")
assert by_position(net) == rules
# It trusts every position: the same function with its hidden units moved is not read.
assert by_position(permute(net, "L1", [1, 0, 2, 3])) is None
