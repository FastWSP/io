from fractions import Fraction
from fastwsp.make.data import from_rule, split
from fastwsp.measure.oracle import Budget, Host
from fastwsp.search.arm import trained

d7 = from_rule("D7")
host = Host(d7, split(d7, 1, 5), Budget(5))
# The start's architecture fitted on 20 labelled points: 10 steps at rate 1/10.
run = trained(host, d7.reference, 20, 10, Fraction(1, 10), 1)
assert run.final.widths == d7.reference.widths
assert run.calls == 0  # it pays in labels, not calls
