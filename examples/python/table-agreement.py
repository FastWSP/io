from fastwsp.ground.edit import apply
from fastwsp.law.table import AgreementFold, agreement, majority_floor
from fastwsp.make.data import from_rule
from fastwsp.make.fault import plant

d5 = from_rule("D5")
faulty = plant(d5.reference, "output_bias", row=1)
print("agreement", agreement(d5.reference, d5.points), agreement(faulty, d5.points))
print("majority floor", majority_floor(d5.points))
# as a fold the caller holds, the points pass through in any number of pieces
fold = AgreementFold(faulty)
fold.add_all(d5.points[:200])
for x, y in d5.points[200:]:
    fold.add(x, y)
print("as a fold", fold.result(), "of", fold.seen)

d8 = from_rule("D8", 20261204)
bent = apply(d8.reference, "L2.W[0, 3] = -20")
# on a curve's table of values, agreement is the score
print("score", agreement(d8.reference, d8.points), agreement(bent, d8.points))
