from fastwsp.ground.assign import Assignment, cheapest, verify_cheapest

costs = [1, 2, 2, 3]
assert verify_cheapest(2, costs, cheapest(2, costs)) == []
wrong = Assignment([0, 1], 4, [0, 0], [1, 3], order=[0, 1])
assert len(verify_cheapest(2, costs, ("found", wrong))) > 0
