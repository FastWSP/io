from fastwsp.ground.lex import punkt_context_fold_bytes, punkt_context_fold_read

data = (
    b"record 18\npunkt-context-fold\nstop 1\n.\nterminators 5\n! . ?\n"
    b"abbreviations 0\n\ncollocation 6\n197/25\nstarter 2\n30\nordinals 2\nno\n"
    b"tokens 1\n5\nsure 1\n1\nnumber 5\n1 0 0\ntype 7\n1 0 2 a\ntype 9\n2 1 3 the\n"
    b"pair 16\n1 ##number## the\n"
)
fold = punkt_context_fold_read(data)
assert (fold.tokens, fold.sure, fold.distinct, fold.pairs) == (5, 1, 2, 1)
assert fold.counts("the") == (2, 1)
assert punkt_context_fold_bytes(fold) == data
