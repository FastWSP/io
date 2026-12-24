from fastwsp.ground.span import cover, Cover, Span

spans = [Span(2, 6, 7), Span(4, 9, 3), Span(6, 9, 7)]
tiling = cover(12, spans)
runs = [(r.start, r.end, list(r.labels)) for r in tiling.runs()]
# The two intervals labelled 7 meet at 6, and positions 4 to 8 carry {3, 7} throughout.
assert runs == [(0, 2, []), (2, 4, [7]), (4, 9, [3, 7]), (9, 12, [])]
assert (tiling.length, tiling.count) == (12, 4)
assert Cover.read(tiling.bytes()) == tiling
