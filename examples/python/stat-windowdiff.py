from fastwsp.measure.stat import segment_probes

# Ten sentences; the reference has one boundary, after sentence 4; a probe of 4 sentences
cases = [
    ("two boundaries around it", [3, 5]),
    ("one, a sentence late", [5]),
    ("none", []),
]
for name, hypothesis in cases:
    p = segment_probes(10, [4], hypothesis, 4)
    print(f"{name}: Pk {p.pk} ({p.pk_penalties} of {p.probes}), "
          f"WindowDiff {p.window_diff} ({p.window_diff_penalties} of {p.probes})")

# Pk misses a probe that covers two boundaries where the reference has one;
# WindowDiff counts them. Either may be the reference: the counts are the same both ways
a = segment_probes(10, [4], [3, 5], 4)
b = segment_probes(10, [3, 5], [4], 4)
same = a.pk == b.pk and a.window_diff == b.window_diff
print(f"the two swapped: Pk {b.pk}, WindowDiff {b.window_diff}, "
      f"{'the same' if same else 'not the same'}")
