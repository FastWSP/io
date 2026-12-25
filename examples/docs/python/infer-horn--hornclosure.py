from fastwsp.know.infer import HornRules, horn_closure

rules = HornRules(4, [([], 0), ([0], 1), ([1], 2)])
closure = horn_closure(rules)
assert closure.derived() == [0, 1, 2]
assert closure.stage(2) == 3
assert not closure.follows(3)
