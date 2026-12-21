from fastwsp.make.data import from_rule, split
from fastwsp.make.fault import plant
from fastwsp.measure.oracle import Budget, Host
from fastwsp.measure.stat import gains
from fastwsp.search.arm import no_edit

d7 = from_rule("D7")
host = Host(d7, split(d7, 1, 5), Budget(5))
start = plant(d7.reference, "hot_unit", unit=1)
run = no_edit(host, start)
assert (run.final == start, run.calls) == (True, 0)
assert gains([run]).recovery == 0
