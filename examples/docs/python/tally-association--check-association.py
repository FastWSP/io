from fastwsp.ground.tally import Association, check_association

marks = ["new", "york", None, "new", "york"]
a = Association(2, 2, 2, 4, 1)
assert check_association(marks, "new", "york", a)
assert not check_association(marks, "new", "delhi", a)
assert not check_association(marks, "new", "york", Association(1, 2, 2, 4, 1))
