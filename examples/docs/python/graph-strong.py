from fastwsp.ground.graph import Rows, strong_check, strong_components

# A triangle 0 -> 1 -> 2 -> 0 pointing at the pair 3 <-> 4, and 5 pointing at 4.
rows = Rows(6, [(0, 1, 1), (1, 2, 1), (2, 0, 1), (2, 3, 1), (3, 4, 1), (4, 3, 1), (5, 4, 1)])
parts = strong_components(rows)
assert (parts.nodes(), parts.count()) == (6, 3)
assert parts.part() == [1, 1, 1, 2, 2, 0]
assert parts.out_parent() == [0, 0, 1, 3, 3, 5]
assert parts.out_depth() == [0, 1, 2, 0, 1, 0]
assert parts.in_parent() == [0, 2, 0, 3, 3, 5]
assert parts.in_depth() == [0, 2, 1, 0, 1, 0]
assert parts.cycle() == [0, 1, 2]
assert parts.order() == [5, 0, 1, 2, 3, 4]
strong_check(rows, parts)
