from fastwsp.law.count import edit_size
from fastwsp.make.data import from_rule, split
from fastwsp.make.fault import plant
from fastwsp.measure.oracle import Budget, Host
from fastwsp.search.arm import placebo

d7 = from_rule("D7")
host = Host(d7, split(d7, 1, 5), Budget(5))
start = plant(d7.reference, "hot_unit", unit=1)
run = placebo(host, start, 3, 1)
# One random edit of 3 weights, left in place whatever it scores, for no call.
assert edit_size(run.start, run.final) <= 3
assert run.calls == 0
