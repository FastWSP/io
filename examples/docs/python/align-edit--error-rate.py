from fractions import Fraction
from fastwsp import Refused
from fastwsp.ground.align import error_rate

reference = ["the", "cat", "sat", "on", "the", "mat"]
hypothesis = ["the", "cat", "sat", "down", "on", "a", "mat"]
assert error_rate(reference, hypothesis, 56) == Fraction(1, 3)
assert error_rate(["a"], ["b", "c", "d"], 8) == Fraction(3, 1)
try:
    error_rate([], ["a"], 10)
    raise AssertionError("an empty reference was taken")
except Refused:
    pass
