from fastwsp.law.count import edit_size
from fastwsp.law.sym import canonical, symmetric_copy
from fastwsp.law.table import same_function
from fastwsp.make.data import from_rule

d5 = from_rule("D5")
copy = symmetric_copy(d5.reference, 20261204)
print("moved", edit_size(d5.reference, copy), "of", len(copy.weights()))
print("same function", same_function(d5.reference, copy, d5.domain))
print("same canonical form", canonical(copy) == canonical(d5.reference))
