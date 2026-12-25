from fastwsp.ground.scan import hits_digest

assert len(hits_digest([(1, 4, 3)])) == 64
assert hits_digest([(1, 4, 3)]) != hits_digest([])
