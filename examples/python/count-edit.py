from fastwsp.law.count import edit_share, edit_size, params
from fastwsp.make.data import from_rule
from fastwsp.make.fault import plant

healthy = from_rule("D5").reference
total = params(healthy.widths)
bias = plant(healthy, "output_bias", row=1)
swap = plant(healthy, "swapped_outputs", rows=(0, 1))
for name, faulty in [("output_bias", bias), ("swapped_outputs", swap)]:
    changed = edit_size(healthy, faulty)
    print(name, "changed", changed, "share", edit_share(changed, total))
