from fractions import Fraction
from fastwsp.ground.block import Block

half, quarter = Fraction(1, 2), Fraction(1, 4)
block = Block.from_rationals([2], [half, quarter])
assert block.shape == [2]
assert block.values() == [half, quarter]
assert block.value(1) == quarter
