from fractions import Fraction
from fastwsp.measure.stat import two_way

# Each row adds 3 and each column 1: an additive table leaves no remainder.
t = two_way([[1, 2, 3], [4, 5, 6]])
assert (t.ss_rows, t.ss_columns, t.ss_remainder) == (Fraction(27, 2), 4, 0)
assert t.ss_total == Fraction(35, 2)
assert (t.df_rows, t.df_columns, t.df_remainder) == (1, 2, 2)
