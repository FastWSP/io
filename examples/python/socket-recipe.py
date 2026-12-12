from fastwsp.make.data import from_rule, split
from fastwsp.make.build import Recipe
from fastwsp.host.task import Task
from fastwsp.host.socket import Session
from fastwsp.measure.oracle import Budget

t = from_rule("D5")
parts = split(t, 20261204)
task = Task.write(t, (t.features, t.classes), "arch 3-6-3-3 relu relu linear", 57, 0)
rule = r"if x0 < 2: 1\nelif x1 >= 1 and x0 - x2 >= 1: 2\nelif x1 >= 1: 1\nelse: 0"
d5 = Recipe(f'compile_rules("{rule}", 3, [[0, 7], [0, 7], [0, 7]])')
print(f"{d5.name}, {d5.length} characters")

out = Session("recipe", task, t, parts, Budget(0)).submit(d5)
right, used, within = out.verdict
print(f"{out.form} -> right {right}, used {used}, within {within}")
out = Session("recipe", task, t, parts, Budget(0)).submit(str(t.reference))
tag, reasons = out.verdict
print(f"{out.form} -> {tag}: {', '.join(reasons)}")
