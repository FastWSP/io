from fractions import Fraction
from fastwsp import Refused
from fastwsp.measure.stat import SuccessRule

rule = SuccessRule("P2", budget=20)
text = "rule P2\nrepeats 3\nbudget 20\nfloor 1/2\nover-placebo 1/4\nover-search 2\n"
assert rule.text == text
# Python reads no rule back from its text: written out with every default, it is the same rule.
full = SuccessRule("P2", budget=20, repeats=3, floor=Fraction(1, 2), over_placebo=Fraction(1, 4), over_search=2)
assert full.text == text and full.digest() == rule.digest()
# P2 has no default budget: it must be given.
try:
    SuccessRule("P2")
    raise AssertionError("P2 was made without a budget")
except Refused:
    pass
