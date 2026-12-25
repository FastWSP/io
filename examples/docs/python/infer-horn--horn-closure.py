from fastwsp.know.infer import HornRules, horn_check, horn_closure

rules = HornRules(5, [
    ([], 0), ([], 1), ([0, 1], 2), ([0], 3), ([3], 2), ([0], 4), ([1], 4),
])
closure = horn_closure(rules)
assert closure.derived() == [0, 1, 2, 3, 4]
assert closure.reason(4) == 5
horn_check(rules, closure)
