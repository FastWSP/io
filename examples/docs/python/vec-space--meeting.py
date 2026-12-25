from fastwsp.ground.vec import Space, meet

s = Space(1024, "counts", "fnv1a64")
zero = meet(s, [(3, 1), (5, 1)], s, [(3, 1), (5, -1)])
assert (zero.shared, zero.first, zero.dot) == (2, 3, 0)
assert not zero.is_disjoint
apart = meet(s, [(3, 1)], s, [(5, 1)])
assert apart.is_disjoint and apart.dot is None
