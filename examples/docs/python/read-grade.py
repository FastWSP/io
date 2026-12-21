from fractions import Fraction
from fastwsp.know.read import grade, RuleList
from fastwsp.make.build import compile_truth_table

bits = [[0, 1]] * 2
xor = compile_truth_table([0, 1, 1, 0], 0, 2, "weighted", 16)
right = RuleList("if x0 + x1 == 1: 1\nelse: 0", 2, 2)
or_ = RuleList("if x0 + x1 >= 1: 1\nelse: 0", 2, 2)
assert grade(right, xor, bits)[0] == 1
assert grade(or_, xor, bits) == (Fraction(3, 4), 1)  # wrong at (1, 1)
