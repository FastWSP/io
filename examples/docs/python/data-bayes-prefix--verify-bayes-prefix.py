from fastwsp.make.data import BayesPrefix, NaiveBayesFold, bayes_prefix, verify_bayes_prefix

fold = NaiveBayesFold(3, 2)
fold.add([0, 0, 1], 0)
fold.add([2, 2, 1], 1)
p = bayes_prefix(fold, [0, 0, 0, 0], 19, 16)
assert verify_bayes_prefix(fold, [0, 0, 0, 0], p) == []
# The same value claiming one word fewer is refused with a reason.
forged = BayesPrefix(p.odds, 16, p.bar, 4, 2, 2, 0, 1,
                     p.leader_score, p.runner_up_score)
assert verify_bayes_prefix(fold, [0, 0, 0, 0], forged)
