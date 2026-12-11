from fastwsp.make.data import from_rule, split
from fastwsp.make.fault import plant
from fastwsp.measure.oracle import Host, Budget, Batch

t = from_rule("D5")
parts = split(t, 20261204)
hot = plant(t.reference, "hot_unit", unit=3)
batched = Host(t, parts, Budget(5), batch=Batch(64), seed=20261204)
print("hot unit, 5 batches of 64:", *[batched.aim.evaluate(hot)[0] for _ in range(5)])
whole = Host(t, parts, Budget(1))
print(f"hot unit, all {len(parts.aim)} aim points:", whole.aim.evaluate(hot)[0])
