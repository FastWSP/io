from fastwsp import Refused
from fastwsp.ground.span import nest, check_nesting, Span

touching = [Span(0, 5, 0), Span(5, 8, 0)]
nesting = nest(touching)
f = nesting.forest
assert f is not None and f.parent(0) is None and f.parent(1) is None
assert check_nesting(touching, nesting)
crossing = [Span(0, 4, 0), Span(2, 6, 0), Span(5, 9, 0), Span(1, 3, 0)]
assert nest(crossing).crossing == (3, 1)
empty = Span(3, 3, 0)
try:
    nest([empty])  # an empty interval
    raise AssertionError("an empty interval was nested")
except Refused:
    pass
