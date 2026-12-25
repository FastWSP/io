from fastwsp.measure.score import check_confusion, confusion

truth, given = [0, 1, 1], [0, 0, 1]
assert check_confusion(truth, given, confusion(truth, given, 2))
assert not check_confusion(truth, given, confusion(given, truth, 2))
