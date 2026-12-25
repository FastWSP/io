from fastwsp.ground.tally import Association, order

l = Association((1 << 50) - 1, 1 << 50, 1 << 50, 1 << 62, 1)
m = Association((1 << 50) - 2, 1 << 50, 1 << 50, 1 << 62, 1)
assert l.information() == m.information()  # the enclosures cannot tell them apart
assert order(l, m) == 1
