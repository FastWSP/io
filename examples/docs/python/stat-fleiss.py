from fractions import Fraction

from fastwsp.measure.stat import many_coders, verify_many_coders

# Three coders, two items: unanimous on the first, two against one on the second.
table = [[3, 0], [2, 1]]
v = many_coders(table, 3)
assert (v.counts, v.agreeing) == ((5, 1), 8)
assert (v.observed, v.expected, v.pi) == (Fraction(2, 3), Fraction(13, 18), Fraction(-1, 5))
assert verify_many_coders(table, 3, v) == []
