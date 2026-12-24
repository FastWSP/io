from fastwsp.ground.span import nest, Nesting, Span

nested = nest([Span(0, 10, 1), Span(2, 5, 2)])
assert nested.forest.parent(1) == 0
crossed = nest([Span(0, 5, 1), Span(3, 8, 2)])
assert crossed.crossing == (0, 1)
assert Nesting.read(crossed.bytes()) == crossed
