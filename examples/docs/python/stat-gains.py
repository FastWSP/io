from fastwsp.ground.net import Network
from fastwsp.make.data import from_rule, split
from fastwsp.measure.oracle import Budget, Host
from fastwsp.measure.stat import gains
from fastwsp.search.arm import reference

d7 = from_rule("D7")
host = Host(d7, split(d7, 1, 5), Budget(0))
# A run that left the reference in place: a full repair, recorded as the reference arm ends it.
run = reference(host, Network.zeros_like(d7.reference), d7.reference)
g = gains([run])
assert g.recovery == 1
assert (g.full, g.runs) == (1, 1)
assert g.seen is None  # it scored nothing
