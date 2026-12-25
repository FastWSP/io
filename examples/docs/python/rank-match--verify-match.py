from fractions import Fraction

from fastwsp.ground.pick import Rule
from fastwsp.measure.rank import Collection, Match, best_match, verify_match

docs = [[0, 1, 1], [1, 2], [2, 2, 3]]
c = Collection()
for d in docs:
    c.add(d)
k1, b = Fraction(6, 5), Fraction(3, 4)
rule = Rule(0, above=0)
m = best_match(c, [0], docs, k1, b, 16, rule)
assert verify_match(c, [0], docs, k1, b, 16, rule, m) == []
# A match that carries one unit more is found.
forged = Match(m.slack, m.decision, [[(0, 20886)]])
assert verify_match(c, [0], docs, k1, b, 16, rule, forged)
