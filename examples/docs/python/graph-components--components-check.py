from fastwsp import Refused
from fastwsp.ground.graph import Components, Rows, components, components_check

rows = Rows(3, [(0, 1, 1), (2, 1, 1)])
components_check(rows, components(rows))
# Another true witness of the same parts passes: 2 hung under 1.
other = Components.from_parts([0, 0, 0], [0, 0, 1], [0, 1, 2])
components_check(rows, other)
# A parent edge the rows do not hold is refused: 2 hung under 0.
forged = Components.from_parts([0, 0, 0], [0, 0, 0], [0, 1, 1])
try:
    components_check(rows, forged)
    raise AssertionError("a parent edge the rows do not hold passed")
except Refused:
    pass
