from fastwsp.ground.graph import Rows, components, components_check

# 0 -> 1 -> 2, and 3 alone: read without direction, two parts.
rows = Rows(4, [(0, 1, 1), (1, 2, 1)])
parts = components(rows)
assert (parts.nodes(), parts.count()) == (4, 2)
assert parts.labels() == [0, 0, 0, 3]
assert parts.parents() == [0, 0, 1, 3]
assert parts.depths() == [0, 1, 2, 0]
components_check(rows, parts)
