from fastwsp import Refused
from fastwsp.ground.span import cover, check_cover, Span

spans = [Span(0, 2, 1), Span(2, 4, 1)]
one = cover(4, spans)  # the same label on both sides of 2: one run
assert (one.count, list(one.run(0).labels)) == (1, [1])
assert check_cover(4, spans, one)
assert cover(5, []).count == 1  # one gap, the whole
past = Span(0, 4, 0)
try:
    cover(3, [past])  # it ends past the sequence
    raise AssertionError("an interval past the end of the sequence was taken")
except Refused:
    pass
