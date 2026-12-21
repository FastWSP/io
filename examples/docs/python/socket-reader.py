from fastwsp.host.socket import Reader
from fastwsp.host.task import Task
from fastwsp.make.data import from_rule

d7 = from_rule("D7")
reader = Reader(Task.read(d7, d7.reference), 1, 2)
rule = "if x0 - x1 >= 1: 2\nelif x0 - x1 < 0: 1\nelse: 0"
# The answers for the network, its relabelled twin, its symmetric copy and random weights.
twin = "if x0 - x1 >= 1: 0\nelif x0 - x1 < 0: 2\nelse: 1"
answers = {"network": rule, "twin": twin, "copy": rule, "random": None}
readings = reader.submit(answers)
assert readings.network.verdict == (1, 2)  # read: agreement 1, size 2
assert readings.same
# "No rule" is right on the random network exactly when none exists within the cap.
assert readings.random_right == (not readings.exists)
