from fractions import Fraction
from fastwsp.measure.stat import selection_gain

# The best of 10 candidates, each right half the time, on 50 items: 200 trials.
gain, bound = selection_gain(10, Fraction(1, 2), 50, 200, 1)
# Choosing the largest score gains on paper what no candidate has.
assert gain > 0
assert bound > 0.0
assert selection_gain(1, Fraction(1, 2), 50, 200, 1)[1] == 0.0
