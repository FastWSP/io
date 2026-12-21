from fastwsp.host.task import Task
from fastwsp.make.data import from_rule

d7 = from_rule("D7")
# P4: read the reference network as a rule. The view holds its weights only.
task = Task.read(d7, d7.reference)
assert task.view()[0] == ("task", "read")
reading = "if x0 - x1 >= 1: 2\nelif x0 - x1 < 0: 1\nelse: 0"
assert task.score(reading) == (1, 2)  # read: agreement 1, size 2
# An answer that cannot be scored is a result, not an error.
assert task.score("x0 or x1") == ("refused", ["does not read"])
