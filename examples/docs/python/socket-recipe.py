from fastwsp.host.socket import Session
from fastwsp.host.task import Task
from fastwsp.make.build import Recipe
from fastwsp.make.data import from_rule, split
from fastwsp.measure.oracle import Budget

d7 = from_rule("D7")
task = Task.write(d7, (d7.features, d7.classes), "arch 2-4-2-3 relu relu linear", 100, 0)


def start():
    return Session("recipe", task, d7, split(d7, 1, 5), Budget(0))


# The answer is a program the host reads as data and realizes, never runs.
text = r'compile_rules("if x0 - x1 >= 1: 2\nelif x0 - x1 < 0: 1\nelse: 0", 3, [[0, 9], [0, 9]])'
recipe = Recipe(text)
outcome = start().submit(recipe)
right, used, within = outcome.verdict
assert right == 1 and within
# Any other answer is refused in the verdict.
other = start().submit("arch 2-3 linear")
assert other.verdict == ("refused", ["not a recipe"])
