from fastwsp.ground.lp import maximize

# max x + y subject to x ≤ 1 and y ≤ 2.
rows = [([1, 0], 1), ([0, 1], 2)]
solution = maximize(rows, [1, 1])
assert solution[0] == "optimal", "the program is feasible and bounded"
assert (solution[1], solution[2]) == (3, [1, 2])
