from fastwsp.make.data import from_rule, split
from fastwsp.make.fault import plant
from fastwsp.measure.oracle import Host, Budget, Batch
from fastwsp.measure.stat import gains
from fastwsp.search.arm import random_search, reference

t = from_rule("D5")
parts = split(t, 20261204)
hot = plant(t.reference, "hot_unit", unit=3)
batched = Host(t, parts, Budget(20), batch=Batch(8), seed=20261204)
search = random_search(batched, hot, 2, 20261204)
repair = reference(Host(t, parts, Budget(20)), hot, t.reference)
g = gains(search)
print(
    f"random search: seen {g.seen}, true {g.true}, "
    f"held out {g.held_out}, in place {g.in_place}"
)
print(f"  recovery {g.recovery}")
g = gains([search, repair])
print(
    f"mean with the reference repair: true {g.true}, "
    f"held out {g.held_out}, in place {g.in_place}"
)
print(f"  recovery {g.recovery}, full repairs {g.full} of {g.runs}")
