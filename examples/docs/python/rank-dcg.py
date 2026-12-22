from fastwsp.measure.rank import cumulated_gain

# Their example G' and CG'.
g = [3, 2, 3, 0, 0, 1, 2, 2, 3, 0]
assert cumulated_gain(g) == [3, 5, 8, 8, 8, 9, 11, 13, 16, 16]
