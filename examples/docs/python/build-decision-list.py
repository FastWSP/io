from fastwsp.ground.net import decide
from fastwsp.make.build import compile_rules

# if x ≥ 5 then 1, else if x + y > 6 then 2, else 0; x and y in 0..=9.
rules = [
    ([([1, 0], ">=", 5)], 1),
    ([([1, 1], ">", 6)], 2),
]
domain = [range(10)] * 2
net = compile_rules(rules, 0, 3, domain, "weighted")
assert decide(net, [7, 9]) == 1  # the first rule wins
assert decide(net, [3, 4]) == 2
assert decide(net, [3, 3]) == 0
