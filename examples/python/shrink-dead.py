from fastwsp.make.data import from_rule
from fastwsp.know.shrink import drop_dead
from fastwsp.law.table import same_function
from fastwsp.ground.text import render

t = from_rule("D5")
low_fuel = drop_dead(t.reference, [(0, 1), (0, 7), (0, 7)])
print("widths", t.reference.widths, "->", low_fuel.widths)
print(render(low_fuel))
for label, domain in [("fuel 0..1", [range(2), range(8), range(8)]), ("fuel 0..7", t.domain)]:
    same = same_function(t.reference, low_fuel, domain)
    print(f"{label}:", "same outputs" if same else "other outputs")
