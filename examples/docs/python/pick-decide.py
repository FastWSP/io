from fractions import Fraction

from fastwsp import Refused
from fastwsp.ground.pick import Rule

rule = Rule(Fraction(1, 2), above=0)
assert rule.text() == "pick-rule\nabove 0\nat-least none\nmargin 1/2\n"
assert rule.above == 0
assert rule.at_least is None
# A negative margin is refused.
try:
    Rule(-1)
    raise AssertionError("a negative margin was taken")
except Refused:
    pass
