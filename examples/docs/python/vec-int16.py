from fastwsp.ground.vec import Int16Vectors

# Two vectors of dimension 2: (3, 4) and (6, 8), which point the same way.
v = Int16Vectors.from_i64(2, [3, 4, 6, 8])
assert v.row(0) == [24575, 32767]
assert v.scale(0) == (8388865, -36)
assert v.cosine(0, v, 1, 8) == 256
