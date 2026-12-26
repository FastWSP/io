from fastwsp.ground.vec import Int8Vectors

# three vectors of 4 dimensions as int8 codes, each with one dyadic scale m * 2^e
# whose 127 times holds its peak
values = [0.5, -1.25, 3.0, 0.1, 1.0, -2.5, 6.0, 0.2, -3.0, 0.0, 1.5, 2.0]
v = Int8Vectors.from_f64(4, values)
print(f"{len(v)} vectors of {v.dim}: codes {v.codes()}")
for i in range(len(v)):
    m, e = v.scale(i)
    print(f"  vector {i}: codes {v.row(i)}, scale {m} * 2^{e}")

# between two vectors, exact: the codes' dot product, their cosine, and the similarity
# with its bound, so the dot product of the vectors read
# (0.5 * 1 + 1.25 * 2.5 + 3 * 6 + 0.1 * 0.2 = 21.645) lies within the bound
s, b = v.similarity(0, v, 1), v.bound(0, v, 1)
print(f"codes dot {v.code_dot(0, v, 1)}; similarity {float(s):.6f} within {float(b):.6f}")
print("cosines of vector 0, at 16 places:", v.cosines(0, v, 16))

# the hashing trick's counts, sparsely: only the pairs cross,
# and a vector of zeros has no cosine
sparse = Int8Vectors.from_sparse(6, [[(0, 2), (3, -1)], [(1, 1)], []])
cos = sparse.cosines(0, sparse, 16)
print(f"from pairs: {sparse.codes()} cosines {cos}")
back = "yes" if Int8Vectors.read(v.bytes()) == v else "no"
print(f"{len(v.bytes())} bytes, digest {v.digest()[:16]}..., read back the same: {back}")
