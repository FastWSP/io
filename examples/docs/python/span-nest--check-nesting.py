from fastwsp.ground.span import nest, check_nesting, Span

spans = [Span(0, 10, 1), Span(2, 5, 2)]
nesting = nest(spans)
assert check_nesting(spans, nesting)
# The same forest is not the forest of other intervals.
assert not check_nesting([Span(0, 10, 1), Span(2, 6, 2)], nesting)
