from fastwsp import Refused
from fastwsp.ground.assign import Assignment

a = Assignment([0], 7, [0], [7], order=[0])
assert (a.side, a.columns, a.total, a.only) == (1, (0,), 7, True)
assert (a.row_prices, a.column_prices) == ((0,), (7,))
assert (a.order, a.second) == ((0,), None)
assert len(a.bytes()) == 91
assert Assignment.read(a.bytes()) == a
assert a.digest() == "e2f35541fa04650a92c11ab3f5269d402745dee04efe75558a65ba61823eafc0"
try:
    Assignment([2], 0, [0], [0], order=[0])
    raise AssertionError("a column past the side was taken")
except Refused:
    pass
