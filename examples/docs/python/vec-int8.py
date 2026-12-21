from fastwsp.ground.vec import Int8Vectors

# Two vectors of dimension 2: (3, 4) and (6, 8), which point the same way.
v = Int8Vectors.from_i64(2, [3, 4, 6, 8])
assert (len(v), v.dim) == (2, 2)
assert v.cosine(0, v, 1, 8) == 256
