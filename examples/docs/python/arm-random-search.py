from fastwsp.make.data import from_rule, split
from fastwsp.make.fault import plant
from fastwsp.measure.oracle import Budget, Host
from fastwsp.search.arm import random_search

d7 = from_rule("D7")
host = Host(d7, split(d7, 1, 5), Budget(5))
start = plant(d7.reference, "hot_unit", unit=1)
run = random_search(host, start, 2, 1)
assert run.calls <= 5
assert run.seen is not None, "the start is scored"
first, best = run.seen
assert best >= first  # an edit replaces the best only when it scores higher
