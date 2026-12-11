from fastwsp.law.count import compiled_size, params
from fastwsp.make.build import compile_rules
from fastwsp.make.data import from_rule

# D5: 3 inputs, 3 distinct comparisons, 3 rules, 3 actions
d5 = from_rule("D5")
print("weighted", compiled_size(3, 3, 3, 3), "compiled", params(d5.reference.widths))
layered = compile_rules(d5.rules, d5.default, 3, d5.domain, layout="layered")
print("layered", compiled_size(3, 3, 3, 3, layout="layered"), "compiled", params(layered.widths))
