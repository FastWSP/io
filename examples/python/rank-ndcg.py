from fastwsp.measure.rank import (
    normalized_cumulated_gain, normalized_discounted_cumulated_gain
)

# Järvelin & Kekäläinen's (2000) ranking: each document's gain, 0 where it is not relevant
gains = [3, 2, 3, 0, 0, 1, 2, 2, 3, 0]
# the topic's relevant documents by their gains; the ideal ranking is them highest first,
# 3, 3, 3, 2, 2, 2, 1, 1, 1, 1
recall_base = [1, 2, 3, 1, 2, 3, 1, 2, 3, 1]
# nCG exact, nDCG each an interval that holds the quotient
ncg = normalized_cumulated_gain(gains, recall_base)
ndcg = normalized_discounted_cumulated_gain(gains, recall_base, 2)
for i in range(len(gains)):
    print(f"rank {i + 1}: nCG {ncg[i]}, nDCG {ndcg[i]}")
