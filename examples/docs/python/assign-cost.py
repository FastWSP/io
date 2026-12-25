from fastwsp.ground.assign import cheapest, verify_cheapest

costs = [4, 1, 3, 2, 0, 5, 3, 2, 2]
answer = cheapest(3, costs)
kind, a = answer
assert kind == "found"
assert (a.columns, a.total, a.only) == ((1, 0, 2), 5, True)
assert (a.row_prices, a.column_prices) == ((0, -1, 0), (3, 1, 2))
assert verify_cheapest(3, costs, answer) == []
assert cheapest(1, [None])[0] == "short"
