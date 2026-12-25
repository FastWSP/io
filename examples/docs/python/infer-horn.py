from fastwsp.know.infer import HornRules

rules = HornRules(4, [([1], 2), ([], 0), ([0], 1)])
assert len(rules) == 3
assert rules.rule(2) == ([1], 2)
