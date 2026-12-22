from fastwsp.measure.rank import precision_at_k

# Järvelin & Kekäläinen's (2000) ranking: each document's gain, 0 where it is not relevant
gains = [3, 2, 3, 0, 0, 1, 2, 2, 3, 0]
for k in [1, 4, 5, 10, 20]:
    print(f"P@{k} = {precision_at_k(gains, k)}")  # exact; places past the ranking hold nothing relevant
