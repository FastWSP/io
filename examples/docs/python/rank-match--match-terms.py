from fractions import Fraction

from fastwsp.measure.rank import Collection, match_terms

docs = [[0, 1, 1], [1, 2], [2, 2, 3]]
c = Collection()
for d in docs:
    c.add(d)
k1, b = Fraction(6, 5), Fraction(3, 4)
# Term 1 is in two of the three documents: BM25 takes 29,162 away for it, the match nothing.
assert c.bm25([3, 1, 0], docs[0], k1, b, 16) == -8277
assert match_terms(c, [3, 1, 0], docs[0], k1, b, 16) == [(0, 20885)]
assert match_terms(c, [1], docs[0], k1, b, 16) == []
