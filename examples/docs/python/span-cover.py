from fastwsp import Refused
from fastwsp.ground.span import Span

span = Span(2, 6, 7)
assert (span.start, span.end, span.label) == (2, 6, 7)
empty = Span(3, 3, 0)
assert span.start != span.end and empty.start == empty.end
try:
    Span(5, 4, 0)  # it would end before it starts
    raise AssertionError("a span that ends before it starts was made")
except Refused:
    pass
