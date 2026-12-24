from fastwsp.ground.span import cover, check_cover, Span

spans = [Span(2, 6, 7), Span(4, 9, 3)]
true_one = cover(12, spans)
assert check_cover(12, spans, true_one)
# The cover of other intervals, or of another length, is refused.
assert not check_cover(12, spans[:1], true_one)
assert not check_cover(13, spans, true_one)
