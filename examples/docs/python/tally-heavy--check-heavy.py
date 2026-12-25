from fastwsp.ground.tally import HeavyFold, check_heavy

fold = HeavyFold(1)
fold.push(["1", "1", "2", "3", "3"])
assert fold.items() == [("3", 1)]
assert check_heavy(["1", "1", "2", "3", "3"], fold)
assert not check_heavy(["1", "1", "2", "3"], fold)  # another input
