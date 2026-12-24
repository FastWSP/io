from fastwsp.ground.span import nest, Span

spans = [Span(0, 10, 1), Span(2, 5, 2), Span(2, 5, 3), Span(12, 14, 1)]
nesting = nest(spans)
forest = nesting.forest
# Interval 2 equals interval 1 and was given later, so it is the inner.
assert [forest.parent(i) for i in range(4)] == [None, 0, 1, None]
assert [forest.depth(i) for i in range(4)] == [0, 1, 2, 0]
assert (forest.chain(4), forest.innermost(4)) == ([0, 1, 2], 2)
assert (forest.chain(11), forest.innermost(11)) == ([], None)
assert (len(forest), len(forest) == 0, forest.span(3)) == (4, False, spans[3])
