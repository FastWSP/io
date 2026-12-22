from fastwsp.measure.rank import cumulated_gain, discounted_cumulated_gain

# Järvelin & Kekäläinen's (2000) ranking: each document's gain, 0 where it is not relevant
gains = [3, 2, 3, 0, 0, 1, 2, 2, 3, 0]
cg, dcg = cumulated_gain(gains), discounted_cumulated_gain(gains, 2)  # the cumulated gain exact; each discounted one an interval
for i, g in enumerate(gains):
    print(f"rank {i + 1}: gain {g}, CG {cg[i]}, DCG {dcg[i]}")
