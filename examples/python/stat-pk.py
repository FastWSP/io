from fastwsp.measure.stat import segment_probes

# 20 sentences in four topics of five:
# the reference's boundaries fall after sentences 4, 9 and 14
reference = [4, 9, 14]
# the probe, about half a segment:
# the sources take 20 / (2 · 4) = 2.5 and give no rounding
k = 3
cases = [
    ("the same", [4, 9, 14]),
    ("one boundary a sentence late", [4, 10, 14]),
    ("one boundary missed", [4, 14]),
    ("one boundary too many", [4, 9, 11, 14]),
]
for name, hypothesis in cases:
    p = segment_probes(20, reference, hypothesis, k)
    print(f"{name}: {p.pk_penalties} of {p.probes} probes penalised, Pk = {p.pk}")
