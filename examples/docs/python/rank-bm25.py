from fractions import Fraction
from fastwsp.measure.rank import Collection

# Documents as term indices.
docs = [[0, 1, 1], [1, 2], [2, 2, 3]]
c = Collection()
for d in docs:
    c.add(d)
assert (c.documents, c.length, c.containing(2)) == (3, 8, 2)
# k1 = 6/5, b = 3/4, at 2^16; the two best for the query [0].
top = c.rank([0], docs, Fraction(6, 5), Fraction(3, 4), 16, 2)
assert top[0][0] == 0  # only document 0 holds term 0
assert top[0][1] > 0 and top[1][1] == 0
