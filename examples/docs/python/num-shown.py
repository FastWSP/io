from fractions import Fraction

from fastwsp.ground.num import Shown

shown = Shown.read("0.50")
assert (shown.value, shown.digits) == (Fraction(1, 2), 2)
assert (shown.lo, shown.hi) == (Fraction(99, 200), Fraction(101, 200))
assert shown.against(Fraction(51, 100)) == "below"
assert shown.against(Fraction(1, 2)) == "cannot-tell"
assert shown.decimal() == "0.50"
assert shown.text() == "num-shown\nvalue 1/2\ndigits 2\nlo 99/200\nhi 101/200\n"
