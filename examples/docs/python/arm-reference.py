from fastwsp.make.data import from_rule, split
from fastwsp.make.fault import plant
from fastwsp.measure.oracle import Budget, Host
from fastwsp.measure.stat import gains
from fastwsp.search.arm import reference

d7 = from_rule("D7")
host = Host(d7, split(d7, 1, 5), Budget(5))
start = plant(d7.reference, "hot_unit", unit=1)
run = reference(host, start, d7.reference)
# The healthy network itself: the ceiling of a repair.
assert run.final == d7.reference
assert gains([run]).recovery == 1
