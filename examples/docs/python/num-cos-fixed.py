from fastwsp.ground.num import cos_fixed

# (1, 0) and (1, 1): the cosine is 1/√2, and ⌊256/√2⌋ = 181.
assert cos_fixed(1, 1, 2, 8) == 181
# (1, 0) and (0, 1) are orthogonal; (1, 0) and (−1, 0) are opposite.
assert cos_fixed(0, 1, 1, 8) == 0
assert cos_fixed(-1, 1, 1, 8) == -256
