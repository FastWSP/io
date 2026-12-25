from fastwsp.ground.span import Span
from fastwsp.ground.token import NameRules, Tokens, check_name, name

rules = NameRules.read("names\nseparators _\ncuts l|U")
assert check_name(rules, "fooBar", name(rules, "fooBar"))
# The cut left out: a rule holds inside the one token, which starts a run, label 1.
whole = Tokens("byte", 6, [Span(0, 6, 1)])
assert not check_name(rules, "fooBar", whole)
