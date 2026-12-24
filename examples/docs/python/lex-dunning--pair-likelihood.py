from fastwsp.ground.lex import pair_likelihood

# Of 1,000 tokens, 20 are "new" and 12 are "york"; "york" follows "new" 9 times.
found = pair_likelihood(9, 20, 12, 1000)
assert found.counts == (9, 20, 3, 980)
assert found.ordering == 1
assert found.ratio.lo > 60.0
