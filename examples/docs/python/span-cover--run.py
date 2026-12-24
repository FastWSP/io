from fastwsp.ground.span import cover, Span

tiling = cover(8, [Span(2, 6, 7)])
run = tiling.run(1)
assert run is not None, "the second of three runs"
assert (run.start, run.end, run.labels) == (2, 6, (7,))
