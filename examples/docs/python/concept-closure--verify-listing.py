from fastwsp.make.concept import Context, Listing, concepts, verify_listing

c = Context(3, [[0], [1], [2]])
assert verify_listing(c, concepts(c, None, 10)) == []
# {1} is closed, but {2} comes between it and the empty set.
short = Listing(3, None, [[], [1]])
assert len(verify_listing(c, short)) > 0
