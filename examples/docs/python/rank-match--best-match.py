from fractions import Fraction

from fastwsp.ground.pick import Rule
from fastwsp.measure.rank import Collection, best_match, verify_match

docs = [[0, 1, 1], [1, 2], [2, 2, 3]]
c = Collection()
for d in docs:
    c.add(d)
k1, b = Fraction(6, 5), Fraction(3, 4)
# At least 1, to count as a match at all.
rule = Rule(0, at_least=1)
# By BM25 document 2 alone leads; with the floor, documents 0 and 2 tie, one term each.
m = best_match(c, [3, 1, 0], docs, k1, b, 16, rule)
assert (m.decision.verdict, m.decision.tied) == ("tied", (0, 2))
assert m.carried == (((0, 20885),), ((3, 20885),))
assert verify_match(c, [3, 1, 0], docs, k1, b, 16, rule, m) == []
# A term in two documents of three adds nothing: no document matches.
m = best_match(c, [1], docs, k1, b, 16, rule)
assert (m.decision.verdict, m.slack) == ("nothing", 0)
