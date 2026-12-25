from fractions import Fraction

from fastwsp.ground.pick import Rule, decide, verify_decision

plain = Rule(0)
# Two options share the best score: they tie, and neither is picked.
d = decide([3, 5, 5, 1], plain)
assert (d.verdict, d.tied, d.choice) == ("tied", (1, 2), None)
assert d.gap == 2
# One option leads: it is chosen.
d = decide([Fraction(1, 2), Fraction(1, 3)], plain)
assert (d.choice, d.gap) == (0, Fraction(1, 6))
# The best must be more than 0: nothing.
floor = Rule(0, above=0)
d = decide([0, 0], floor)
assert (d.verdict, d.best) == ("nothing", 0)
assert verify_decision([0, 0], d) == []
