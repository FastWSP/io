from fastwsp.make.data import from_rule, split
from fastwsp.make.fault import plant
from fastwsp.ground.edit import diff
from fastwsp.measure.oracle import Host, Budget
from fastwsp.measure.stat import gains
from fastwsp.search.arm import random_search

t = from_rule("D5")
hot = plant(t.reference, "hot_unit", unit=3)
host = Host(t, split(t, 20261204), Budget(25))

run = random_search(host, hot, 2, 0)
first, best = run.seen
print(f"aim part: first {first}, best {best}")
print(diff(hot, run.final))
print(f"report part: start {run.held_out[0]}, final {run.reported}, reference {run.ceiling}")
print(f"calls {run.calls}, recovery {gains(run).recovery}")
