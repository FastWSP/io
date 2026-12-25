from fastwsp.make.data import NaiveBayesFold, bayes_prefix

fold = NaiveBayesFold(3, 2)
fold.add([0, 0, 1], 0)
fold.add([2, 2, 1], 1)
p = bayes_prefix(fold, [0, 0, 0, 0], 19, 16)
assert p.words == 3
# No prefix of a document of term 1 alone leads, at any odds.
none = bayes_prefix(fold, [1, 1, 1, 1], 1, 16)
assert none.words is None
