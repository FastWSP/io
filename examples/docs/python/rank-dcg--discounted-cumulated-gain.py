from fastwsp.measure.rank import discounted_cumulated_gain

# Their example G', base 2: they print DCG' = 3, 5, 6.89, 6.89, 6.89, 7.28, 7.99, 8.66, 9.61, 9.61.
g = [3, 2, 3, 0, 0, 1, 2, 2, 3, 0]
dcg = discounted_cumulated_gain(g, 2)
assert (dcg[0].lo, dcg[0].hi) == (3.0, 3.0)
assert dcg[2].lo > 6.89 and dcg[2].hi < 6.90  # 5 + 3 / log₂ 3 = 6.8928…
assert abs(dcg[9].lo - 9.61) < 0.005
