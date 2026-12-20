from fastwsp.measure.stat import inter_coder

# Scott pools the two coders: chance is the square of each category's share of all the labels
first = [0] * 46 + [1] * 44 + [2] * 10                    # Artstein & Poesio (2008), Table 4,
second = [0] * 46 + [0] * 6 + [1] * 32 + [2] * 6 + [2] * 10  # item for item
t = inter_coder(first, second, 3)
print(f"observed {t.observed}; by chance, pooled: {t.scott_expected}")
print(f"pi = {t.scott_pi}, about {float(t.scott_pi):.4f}; kappa = {t.cohen_kappa}, about {float(t.cohen_kappa):.4f}")

# where the coders lean differently, Cohen's chance falls and kappa climbs above pi
first = [0] * 60 + [1] * 40
second = [0] * 30 + [1] * 30 + [0] * 10 + [1] * 30
t = inter_coder(first, second, 2)
print(f"one leans 60/40, the other 40/60: observed {t.observed}, pi {t.scott_pi}, kappa {t.cohen_kappa}")
