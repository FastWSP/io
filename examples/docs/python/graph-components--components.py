from fastwsp.ground.graph import Rows, components, components_check

# A triangle 0 -> 1 -> 2 -> 0 joined to the pair 3 <-> 4, and 5 pointing at 4.
rows = Rows(6, [(0, 1, 1), (1, 2, 1), (2, 0, 1), (2, 3, 1), (3, 4, 1), (4, 3, 1), (5, 4, 1)])
parts = components(rows)
assert parts.count() == 1
assert parts.labels() == [0, 0, 0, 0, 0, 0]
assert parts.parents() == [0, 0, 1, 2, 3, 4]
assert parts.depths() == [0, 1, 2, 3, 4, 5]
components_check(rows, parts)
