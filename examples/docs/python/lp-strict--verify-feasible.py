from fastwsp.ground.lp import verify_feasible

# x ≤ 1 and x ≥ 1 have the point 1, so multipliers that only add them to 0 ≤ 0 prove nothing.
rows = [([1], 1), ([-1], -1)]
forged = ("none", [1, 1])
assert verify_feasible(rows, [False, False], forged) == [
    "Σ y_r β_r = 0 and y uses no strict row"
]
# With the first row strict the same multipliers say 0 < 0, and they hold.
assert verify_feasible(rows, [True, False], forged) == []
