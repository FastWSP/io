from fastwsp.ground.tally import Association, check_enclosure

a = Association(2, 1, 2, 12, 4)
lower, upper = a.information()
assert check_enclosure(a, False, lower, upper)
assert not check_enclosure(a, True, lower, upper)  # log₂ 3 is 2 below
assert check_enclosure(a, False, 3, 4)
