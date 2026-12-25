from fastwsp import BudgetSpent
from fastwsp.ground.wide import WideInteger

two_64 = WideInteger.parse("18446744073709551616", 3)
square = two_64 * two_64
assert str(square) == "340282366920938463463374607431768211456"
assert (square.limbs, square.bits, square.budget) == (3, 129, 3)
# The same product under a budget of two limbs is refused, never cut short.
narrow = two_64.with_budget(2)
try:
    narrow * narrow
    raise AssertionError("a product of three limbs was held in two")
except BudgetSpent as refused:
    assert refused.budget == 2
# Division is Euclidean: the remainder is never negative.
d = WideInteger(-7, 64).div_rem(WideInteger(2, 64))
# int() narrows nothing: an int holds any whole number.
assert (int(d.quotient), int(d.remainder)) == (-4, 1)
assert WideInteger.read(square.bytes(), 3) == square
