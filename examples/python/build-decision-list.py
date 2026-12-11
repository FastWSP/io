from fastwsp.make.build import compile_rules
from fastwsp.ground.net import decide
from fastwsp.ground.text import render

# a thermostat on t in 0..9: t < 3 heats (1), t > 6 cools (2), otherwise off (0)
rules = [([([1], "<", 3)], 1), ([([1], ">", 6)], 2)]
weighted = compile_rules(rules, 0, 3, [range(10)])
layered = compile_rules(rules, 0, 3, [range(10)], layout="layered")
print(render(weighted))
print("weighted on t = 0..9:", *[decide(weighted, [t]) for t in range(10)])
print("layered  on t = 0..9:", *[decide(layered, [t]) for t in range(10)])
