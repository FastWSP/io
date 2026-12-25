from fastwsp.ground.tally import HeavyFold, check_heavy

tokens = ["a", "b", "a", "c", "a", "b", "d"]
fold = HeavyFold(2)
fold.push(tokens)
assert fold.items() == [("a", 1)]
assert (fold.seen(), fold.kept(), fold.slack()) == (7, 1, 2)
assert (fold.floor("a"), fold.ceiling("a")) == (1, 3)  # a was taken 3 times
assert (fold.floor("b"), fold.ceiling("b")) == (0, 2)  # b twice
assert check_heavy(tokens, fold)

# Two parts merged keep the bound, though not always the bytes of the whole.
left = HeavyFold(2)
left.push(tokens[:3])
right = HeavyFold(2)
right.push(tokens[3:])
left.merge(right)
assert check_heavy(tokens, left)
