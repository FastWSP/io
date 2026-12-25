from fastwsp.ground.tally import PairFold, check_pairs

marks = ["a", "b", None, "a"]
fold = PairFold(1, 10)
fold.push(["a", "b"])
fold.cut()
fold.push(["a"])
assert check_pairs(marks, 1, fold)
assert not check_pairs(marks, 2, fold)  # another reach
assert not check_pairs(["a", "b", "a"], 1, fold)  # no cut: (b, a) is a pair
