from fractions import Fraction

from fastwsp.ground.seed import round_onto

x, grid = Fraction(7, 3), Fraction(1, 2)
assert round_onto(x, grid, 7, "round", 0).up
assert not round_onto(x, grid, 7, "round", 1).up
# On the grid, the value itself, and no word read.
five = round_onto(Fraction(5), Fraction(1), 7, "round", 0)
assert (five.result, five.used) == (Fraction(5), 0)
