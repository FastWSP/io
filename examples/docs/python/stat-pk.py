from fractions import Fraction
from fastwsp.measure.stat import segment_probes

# Ten units; the reference has one boundary, after unit 4; the hypothesis puts two around it.
p = segment_probes(10, [4], [3, 5], 4)
assert (p.probes, p.pk_penalties, p.window_diff_penalties) == (6, 2, 4)
# Pk misses the probes that cover two boundaries where the reference has one; WindowDiff not.
assert (p.pk, p.window_diff) == (Fraction(1, 3), Fraction(2, 3))
