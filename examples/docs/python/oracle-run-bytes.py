from fastwsp import Refused
from fastwsp.ground.net import Network
from fastwsp.make.data import from_rule, split
from fastwsp.measure.oracle import Budget, Host, Run
from fastwsp.search.arm import reference

d7 = from_rule("D7")
host = Host(d7, split(d7, 1, 5), Budget(0))
start = Network.zeros_like(d7.reference)
# The host records a run as an arm ends it: here the reference arm, which leaves the reference in place.
run = reference(host, start, d7.reference)
assert run.reported == run.ceiling
data = run.bytes()
assert data.startswith(b"record 7\narm-run\n")
assert Run.read(data).bytes() == data
# The record was the host's one reading of the report part.
try:
    host.report(start)
    raise AssertionError("the report part was read twice")
except Refused:
    pass
