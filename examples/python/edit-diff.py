from fastwsp.ground.edit import apply, diff
from fastwsp.make.data import from_rule
from fastwsp.make.fault import plant

healthy = from_rule("D5").reference
faulty = plant(healthy, "output_bias", row=1)
print("fault:", diff(healthy, faulty))
repair = diff(faulty, healthy)
print("repair:", repair)
print("statements", len(repair), "repaired", apply(faulty, repair) == healthy)
