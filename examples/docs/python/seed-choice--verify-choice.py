from fractions import Fraction

from fastwsp.ground.seed import Choice, choose, verify_choice

weights = [Fraction(w) for w in (1, 2, 3)]
c = choose(weights, "plain", 7, "choice", 0, 64)
assert verify_choice(weights, 7, "choice", c) == []
forged = Choice("plain", 3, 2, 0, 2, 2, 0)
assert len(verify_choice(weights, 7, "choice", forged)) > 0
