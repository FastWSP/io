from fastwsp import Refused
from fastwsp.ground.net import decide
from fastwsp.make.build import compile_truth_table

# XOR: actions for 00, 01, 10, 11; default 0, two actions, at most 16 inputs.
xor = compile_truth_table([0, 1, 1, 0], 0, 2, "weighted", 16)
assert decide(xor, [0, 1]) == 1
assert decide(xor, [1, 1]) == 0
# A table of 2^n entries only.
try:
    compile_truth_table([0, 1, 1], 0, 2, "weighted", 16)
    raise AssertionError("a table of 3 entries was taken")
except Refused:
    pass
