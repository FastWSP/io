from fastwsp import Refused
from fastwsp.make.data import from_rule, split
from fastwsp.make.fault import plant
from fastwsp.measure.oracle import Budget, Host
from fastwsp.search.choose import pick

d7 = from_rule("D7")
host = Host(d7, split(d7, 1, 5), Budget(0))
faulty = plant(d7.reference, "hot_unit", unit=1)
candidates = [str(faulty), "not a network", str(d7.reference)]
# Chosen on the select part, which the programmer never sees; no call is spent.
assert pick(host, candidates) == 2
try:
    pick(host, [])
    raise AssertionError("an empty choice was made")
except Refused:
    pass
