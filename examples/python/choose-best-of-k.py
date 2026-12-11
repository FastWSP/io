from fastwsp.make.data import from_rule, split
from fastwsp.make.fault import plant
from fastwsp.measure.oracle import Host, Budget
from fastwsp.search.choose import pick

t = from_rule("D5")
host = Host(t, split(t, 20261204), Budget(0))
candidates = [
    "not a network",
    "arch 3-6-3-3 relu relu linear",
    str(plant(t.reference, "hot_unit", unit=3)),
    str(plant(t.reference, "output_bias", row=0)),
]
print("kept", pick(host, candidates))
print("kept", pick(host, candidates + [str(t.reference)]))
print("kept", pick(host, candidates[:1]))
print("calls", host.calls)
