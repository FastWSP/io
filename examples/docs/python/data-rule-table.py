from fastwsp import Refused
from fastwsp.make.data import from_rule

d7 = from_rule("D7")
assert len(d7.points) == 100  # every point of 0..=9 × 0..=9
# D1 draws its parameters, so it needs a seed; the same seed draws the same table.
try:
    from_rule("D1")
    raise AssertionError("D1 was drawn without a seed")
except Refused:
    pass
# A table is named by its digest: the same digest, the same table.
assert from_rule("D1", 7).digest() == from_rule("D1", 7).digest()
