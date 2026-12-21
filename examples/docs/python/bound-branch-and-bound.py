from fastwsp.know.bound import complete
from fastwsp.make.build import xor

unit_box = [(0, 1), (0, 1)]
# The exact maximum of y, with a point where it is reached.
top = complete(xor(), unit_box, ([1], 0), 100)
assert top["bound"] == 1
assert top["x"][0] + top["x"][1] == 1
# The maximum of −y is 0, so y is never negative on the box.
assert complete(xor(), unit_box, ([-1], 0), 100)["bound"] == 0
