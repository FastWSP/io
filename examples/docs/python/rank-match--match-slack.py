from fastwsp.measure.rank import Collection, match_slack

c = Collection()
for d in [[0, 1, 1], [1, 2], [2, 2, 3]]:
    c.add(d)
# Terms 0 and 3 are each in one document of three; term 1 is in two, and cannot add.
assert match_slack(c, [3, 1, 0]) == 6
assert match_slack(c, [0, 0, 3]) == 9
assert (match_slack(c, [1]), match_slack(c, [])) == (0, 0)
