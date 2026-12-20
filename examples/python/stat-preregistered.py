from fractions import Fraction
from fastwsp.measure.stat import SuccessRule, Evidence, judge

rule = SuccessRule("P1", size_limit=57)
recorded = rule.digest()
print(rule.text, end="")
print("recorded", recorded)
for label, evidence in [("right everywhere, 57 weights", Evidence.write(1, 57)),
                        ("63/64 right, 60 weights", Evidence.write(Fraction(63, 64), 60))]:
    tag, unmet, _ = judge(rule, evidence, recorded)
    print(f"{label}: {tag}" + "".join(f"; {reason}" for _, reason in unmet))
try:
    judge(SuccessRule("P1", size_limit=60), Evidence.write(1, 60), recorded)
except Exception as e:
    print("the limit moved after the run:", type(e).__name__, e)
