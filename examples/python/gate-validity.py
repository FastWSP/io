from fastwsp.ground.gate import check
from fastwsp.make.data import from_rule

d5 = from_rule("D5").reference
odd = [([[1.0, float("nan")]], [2e7], "linear")]
print("reference:", " ".join(check(d5, 3, 3, 57)) or "passes")
print("at most 50:", " ".join(check(d5, 3, 3, 50)))
print("two outputs:", " ".join(check(d5, 3, 2, 57)))
print("NaN and 2e7:", " ".join(check(odd, 2, 1, 57)))
