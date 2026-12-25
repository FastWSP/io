from fastwsp.make.data import NaiveBayesFold, bayes_prefix, verify_bayes_prefix

# 4 terms, 2 classes: class 0 holds term 0 three times, class 1 term 2.
fold = NaiveBayesFold(4, 2)
fold.add([0, 0, 0, 1], 0)
fold.add([2, 2, 2, 3], 1)
p = bayes_prefix(fold, [0, 0, 0, 0], 8, 16)
assert p.words == 2  # two words prove class 0 past odds of 8
assert (p.leader, p.runner_up) == (0, 1)
assert p.proved_lead >= p.bar
assert verify_bayes_prefix(fold, [0, 0, 0, 0], p) == []
