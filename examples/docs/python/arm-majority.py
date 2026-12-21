from fastwsp.ground.net import decide
from fastwsp.make.data import from_rule, split
from fastwsp.measure.oracle import Budget, Host
from fastwsp.search.arm import majority

d7 = from_rule("D7")
host = Host(d7, split(d7, 1, 5), Budget(5))
run = majority(host, d7.reference)
# One class everywhere, for no call.
cls = decide(run.final, [0, 0])
assert decide(run.final, [9, 4]) == cls
assert run.calls == 0
