from fastwsp.ground.graph import Rows, strong_check, strong_components

# 0 <-> 1 -> 2, and 2 -> 2: two parts, the pair first, and the loop at 2 is not the cycle
# named, the pair's part having the lower number.
rows = Rows(3, [(0, 1, 1), (1, 0, 1), (1, 2, 1), (2, 2, 1)])
parts = strong_components(rows)
assert parts.part() == [0, 0, 1]
assert parts.cycle() == [0, 1]
strong_check(rows, parts)
