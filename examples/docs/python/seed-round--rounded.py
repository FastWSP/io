from fractions import Fraction

from fastwsp.ground.seed import Rounded, round_onto

r = round_onto(Fraction(7, 3), Fraction(1, 2), 7, "round", 0)
assert (r.low, r.high, r.chance) == (Fraction(2), Fraction(5, 2), Fraction(2, 3))
assert (r.at, r.used, r.up, r.result) == (0, 1, True, Fraction(5, 2))
again = Rounded(r.x, r.grid, r.low, r.high, r.chance, r.at, r.used, r.up)
assert again == r
assert r.digest() == "4e7d34456166371adc1d6d55e16ec4f5c173f58a9109b8ebcc62a8d35326b6e1"
