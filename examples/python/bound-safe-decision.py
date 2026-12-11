from fractions import Fraction
from fastwsp.make.data import from_rule
from fastwsp.ground.net import decide
from fastwsp.know.bound import decision_safe

t = from_rule("D5")
x = [7, 7, 4]
print("fuel 7, load 7, dist 4:", t.classes[decide(t.reference, x)])
for delta in (Fraction(1, 1000), Fraction(1, 500)):
    safe = decision_safe(t.reference, x, delta)
    print(f"every weight moved by up to {delta}:", "safe" if safe else "not proven safe")
