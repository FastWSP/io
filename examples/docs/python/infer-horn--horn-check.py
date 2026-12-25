from fastwsp import Refused
from fastwsp.know.infer import HornRules, horn_check, horn_closure

rules = HornRules(2, [([], 0), ([0], 1)])
other = HornRules(2, [([], 0)])
horn_check(rules, horn_closure(rules))
try:
    horn_check(rules, horn_closure(other))
    raise AssertionError("the closure of other rules was accepted")
except Refused:
    pass
