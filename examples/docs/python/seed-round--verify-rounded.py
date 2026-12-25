from fractions import Fraction

from fastwsp.ground.seed import Rounded, round_onto, verify_rounded

r = round_onto(Fraction(7, 3), Fraction(1, 2), 7, "round", 0)
assert verify_rounded(7, "round", r) == []
down = Rounded(r.x, r.grid, r.low, r.high, r.chance, 0, 1, False)
assert len(verify_rounded(7, "round", down)) > 0
