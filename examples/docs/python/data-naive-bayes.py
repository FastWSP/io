from fastwsp.make.data import NaiveBayesFold

# 3 terms, 2 classes; a document is its list of term indices.
a = NaiveBayesFold(3, 2)
a.add([0, 0, 1], 0)
b = NaiveBayesFold(3, 2)
b.add([2, 2, 1], 1)
a.merge(b)
assert a.count(0, 0) == 2
assert a.documents == [1, 1]
scores = a.scores([0, 0], 16)
assert scores[0] > scores[1]
