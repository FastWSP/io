from fractions import Fraction

from fastwsp.ground.pick import Rule
from fastwsp.measure.rank import Collection, best_match

docs = [[0, 1, 1], [1, 2], [2, 2, 3]]
c = Collection()
for d in docs:
    c.add(d)
# The best must score above 0; no margin beyond the slack.
rule = Rule(0, above=0)
m = best_match(c, [0], docs, Fraction(6, 5), Fraction(3, 4), 16, rule)
assert (m.slack, m.decision.verdict, m.decision.choice) == (3, "chosen", 0)
assert (m.carried, m.scores) == ((((0, 20885),),), (20885,))
assert m.text().endswith("tied 0\ngap 20885\ncarried 0 0:20885\n")
assert m.bytes() == m.text().encode()
assert m.digest().startswith("99fc4ed9")
