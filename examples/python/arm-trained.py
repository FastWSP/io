from fractions import Fraction
from fastwsp.make.data import from_rule, split
from fastwsp.make.fault import plant
from fastwsp.measure.oracle import Host, Budget
from fastwsp.measure.stat import gains
from fastwsp.search.arm import trained

t = from_rule("D5")
hot = plant(t.reference, "hot_unit", unit=3)
parts = split(t, 20261204)

for labels in [8, 32, 128, 255]:
    run = trained(Host(t, parts, Budget(0)), hot, labels, 300, Fraction(1, 10), 0)
    print(f"{labels} labels: final {run.reported}, calls {run.calls}, recovery {gains(run).recovery}")
