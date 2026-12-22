from fractions import Fraction
from fastwsp.measure.stat import mcnemar, selective_paired

# Two classifiers on ten items, None an abstention. The first is right on seven the second
# gets wrong, and wrong on one the second gets right; they tie on the other two.
key = [0, 1, 0, 1, 0, 1, 0, 1, 0, 1]
a = [0, 1, 0, 1, 0, 1, 0, 1, None, 0]
b = [1, 0, 1, 0, 1, 0, 1, 1, None, 1]
wins, losses = selective_paired(a, b, key)
assert (wins, losses) == (7, 1)
# Fagerland, Lydersen & Laake's first table: 0.0703 and 0.0391, exactly.
test = mcnemar(wins, losses)
assert test.exact == Fraction(9, 128)
assert test.mid_exact == Fraction(5, 128)
# Past 127 discordant items the fractions pass 128 bits; the bounds always hold the value.
large = mcnemar(400, 600)
assert large.exact is None
assert 2.7e-10 < large.bounds.lo and large.bounds.hi < 2.8e-10
