from fastwsp import OutsideDomain
from fastwsp.make.concept import Listing

l = Listing(2, None, [[], [0, 1]])
assert l.ended and l.whole
assert l.text() == "concept-listing\nattributes 2\nafter start\nintent none\nintent 0 1\n"
# {1} comes before {0}: the smallest attribute they differ in is 0, which {0} holds.
try:
    Listing(2, None, [[0], [1]])
    raise AssertionError("{0} was taken before {1}")
except OutsideDomain:
    pass
