from fastwsp import Refused
from fastwsp.measure.score import PairsInOrder, check_pairs, pairs_in_order

high, low = [1, 2], [1, 2]
claim = pairs_in_order(high, low)
assert check_pairs(high, low, claim, 4)
assert not check_pairs(high, low, PairsInOrder(2, 1, 1, 2, 2), 4)
try:
    check_pairs(high, low, claim, 3)
    raise AssertionError("a budget of 3 for 4 pairs was not refused")
except Refused:
    pass
