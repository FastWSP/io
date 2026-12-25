from fastwsp import Refused
from fastwsp.ground.token import NameRules, name, name_words

rules = NameRules.read("names\nseparators _\ncuts l|U a|9 9|a")
assert name_words("x86_64", name(rules, "x86_64")) == ["x", "86", "64"]
# The tokens of another name do not fit this one.
try:
    name_words("x86", name(rules, "x86_64"))
    raise AssertionError("the pieces of x86_64 were taken for x86")
except Refused:
    pass
