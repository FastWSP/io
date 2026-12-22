from fastwsp.measure.stat import choose, information_gain

# Quinlan (1986), Table 1: 14 Saturday mornings, 9 of class P and 5 of class N; each value's row its (P, N) counts
table = [("outlook", [[2, 3], [4, 0], [3, 2]]), ("temperature", [[2, 2], [4, 2], [3, 1]]),
         ("humidity", [[3, 4], [6, 1]]), ("windy", [[6, 2], [3, 3]]),
         ("outlook, its values in another order", [[4, 0], [3, 2], [2, 3]])]
gains = [information_gain(rows) for _, rows in table]
print(f"the class before any question: {gains[0].prior} bits")
for (name, _), g in zip(table, gains):
    print(f"{name}: gain {g.gain} bits")  # an interval that holds the true gain
best = choose(gains).best  # compared exactly, so a tie is found, and given whole
print(f"the largest gain: {', and '.join(table[i][0] for i in best)}")
