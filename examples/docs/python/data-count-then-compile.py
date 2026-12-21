from fractions import Fraction
from fastwsp.ground.net import decide
from fastwsp.make.data import ObservedFold

fold = ObservedFold([[0, 1]], ["no", "yes"], "all")
fold.add([1], 1, "aim")
fold.add([1], 1, "aim")
fold.add([1], 0, "aim")
fold.add([0], 0, "aim")
lookup = fold.result()
# The commonest class at each input, compiled; 3 of the 4 labels can be met.
assert decide(lookup.reference, [1]) == 1
assert decide(lookup.reference, [0]) == 0
assert lookup.ceiling == Fraction(3, 4)
