from fastwsp.ground.tally import PairFold, check_pairs

whole = PairFold(2, 100)
whole.push(["a", "b", "a", "b"])
assert (whole.pair("a", "b"), whole.pair("b", "a"), whole.pair("a", "a")) == (2, 1, 1)
assert (whole.count("a"), whole.tokens(), whole.entries()) == (2, 4, 6)

# Cut anywhere: the parts folded apart and merged are the whole, to the byte.
left = PairFold(2, 100)
left.push(["a", "b"])
right = PairFold(2, 100)
right.push(["a", "b"])
left.merge(right)
assert left.digest() == whole.digest()

# A cut is a place no pair crosses.
cut = PairFold(2, 100)
cut.push(["a", "b"])
cut.cut()
cut.push(["a", "b"])
assert (cut.pair("a", "b"), cut.pair("b", "a")) == (2, 0)
assert check_pairs(["a", "b", None, "a", "b"], 2, cut)
