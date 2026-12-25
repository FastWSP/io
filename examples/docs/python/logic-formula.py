from fastwsp import GrammarError
from fastwsp.ground.logic import canonical

loose = "real x\nreal y\n\na:  ((1 x+ 2/4 y>=0.50))"
assert canonical(loose) == "real x\nreal y\na: x + 1/2 y >= 1/2\n"
# Every line that does not read is named, with its number and the first thing wrong with it.
try:
    canonical("real x\nc: y <= 1\nreal x\nd: x <\n")
    raise AssertionError("a text with three wrong lines was read")
except GrammarError as e:
    assert e.errors[0] == (2, "y is not declared")
    assert e.errors[1] == (3, "a declaration after a claim")
    assert e.errors[2] == (4, "unexpected end of line")
