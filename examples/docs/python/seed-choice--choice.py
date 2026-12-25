from fractions import Fraction

from fastwsp.ground.seed import Choice, choose

weights = [Fraction(w) for w in (1, 2, 3)]
c = choose(weights, "plain", 7, "choice", 0, 64)
assert (c.index, c.used, c.draws, c.refused) == (0, 2, 2, 0)
assert c == Choice("plain", 3, 0, 0, 2, 2, 0)
text = "seed-choice\nscale plain\noptions 3\nat 0\nused 2\ndraws 2\nrefused 0\nindex 0\n"
assert c.text() == text
