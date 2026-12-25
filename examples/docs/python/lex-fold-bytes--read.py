from fastwsp import Refused
from fastwsp.ground.lex import punkt_fold_bytes, punkt_fold_read

data = (
    b"record 10\npunkt-fold\nstop 1\n.\nalternative 6\n99/100\nthreshold 4\n3/10\n"
    b"tokens 1\n2\nperiods 1\n1\ntype 6\n1 0 dr\n"
)
fold = punkt_fold_read(data)
assert (fold.tokens, fold.distinct) == (2, 1)
assert punkt_fold_bytes(fold) == data
# One token cannot hold two: refused, and nothing is built.
forged = (
    b"record 10\npunkt-fold\nstop 1\n.\nalternative 6\n99/100\nthreshold 4\n3/10\n"
    b"tokens 1\n1\nperiods 1\n1\ntype 5\n1 1 a\n"
)
try:
    punkt_fold_read(forged)
    raise AssertionError("a record of one token that holds two was read")
except Refused:
    pass
