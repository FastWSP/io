from fastwsp.ground.lex import tile

# The gaps' scores dip at gap 2: the one boundary.
scores = [4, 4, 0, 4, 4]
tiling = tile(scores, 2, 0, "liberal", 1)
assert tiling.boundaries == [2]
