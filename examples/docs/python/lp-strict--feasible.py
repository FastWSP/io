from fastwsp.ground.lp import feasible

# x < 1 and x ≥ 1: the two rows, added, say 0 < 0.
rows = [([1], 1), ([-1], -1)]
answer = feasible(rows, [True, False])
assert answer == ("none", [1, 1])
