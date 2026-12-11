from fastwsp.law.count import params
from fastwsp.make.data import from_rule

print("500-32-32-5 params", params([500, 32, 32, 5]))
d5 = from_rule("D5").reference
print("D5 widths", d5.widths, "params", params(d5.widths), "weights", len(d5.weights()))
