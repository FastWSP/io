from fractions import Fraction
from fastwsp.measure.stat import Permutations

# Two blocks of two units: 2!·2! = 4 arrangements, the identity and 3 others, all dealt.
perms = Permutations([2, 2], 100, 1, "example")
assert perms.exhaustive
assert perms.count == 3
assert perms.arrangement(0) == [0, 1, 3, 2]
# The caller's statistic at each arrangement, against the observed 5: one reaches it.
p = perms.p_value(5, [1, 5, 2])
assert (p.extreme, p.arrangements) == (1, 3)
assert p.p == Fraction(1, 2)  # (1 + 1)/(3 + 1)
