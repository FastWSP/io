from fastwsp.make.data import from_rule
from fastwsp.make.fault import plant, is_invisible
from fastwsp.ground.net import decide

d7 = from_rule("D7")
healthy = d7.reference
faults = [("hot_unit", {"unit": 1}), ("output_bias", {"row": 1}),
          ("swapped_outputs", {"rows": (1, 2)}), ("mirrored_inputs", {"columns": (0, 1)})]
for kind, place in faults:
    faulty = plant(healthy, kind, **place)
    right = sum(decide(faulty, x) == y for x, y in d7.points)
    invisible = is_invisible(faulty, healthy)
    print(f"{kind}: invisible {invisible}, right on {right} of {len(d7.points)}")
print("healthy against itself: invisible", is_invisible(healthy, healthy))
