from fastwsp import Refused
from fastwsp.ground.graph import Rows, StrongComponents, strong_check, strong_components

rows = Rows(3, [(0, 1, 1), (1, 2, 1), (2, 0, 1)])
strong_check(rows, strong_components(rows))
# Another true witness passes: the tree out of 0 is 0 -> 1 -> 2 either way, and the cycle
# may be named from any of its nodes.
other = StrongComponents.from_parts(
    [0, 0, 0], [0, 0, 1], [0, 1, 2], [0, 2, 0], [0, 2, 1], [1, 2, 0]
)
strong_check(rows, other)
# A cycle with a step the rows do not hold is refused.
forged = StrongComponents.from_parts(
    [0, 0, 0], [0, 0, 1], [0, 1, 2], [0, 2, 0], [0, 2, 1], [0, 2, 1]
)
try:
    strong_check(rows, forged)
    raise AssertionError("a cycle with a step the rows do not hold passed")
except Refused:
    pass
