from fractions import Fraction
from fastwsp.ground.block import Block

# many exact numbers in one array: a shape, one whole numerator a place,
# one denominator for all
b = Block.from_i32([2, 3], [2, 4, 6, 8, 10, 12], 4)
# 2/4 ... 12/4, kept in lowest terms
print(f"shape {tuple(b.shape)}, {len(b)} values, {b.kind}, over {b.denominator}")
print("rows:", " | ".join(" ".join(str(v) for v in row) for row in b.rows()))

# one canonical form: the same values give the same bytes and digest,
# however they were handed in
same = Block.from_rationals([2, 3], [Fraction(1, 2), 1, Fraction(3, 2), 2, Fraction(5, 2), 3])
wide = Block.from_i64([2, 3], [1, 2, 3, 4, 5, 6], 2)
print("from fractions, the same block:", "yes" if same == b else "no",
      "| from i64, held as", wide.kind)
data = b.bytes()
back = "yes" if Block.read(data) == b else "no"
print(f"{len(data)} bytes, digest {b.digest()[:16]}..., read back the same: {back}")
try:
    Block.from_i32([2, 2], [1, 2, 3], 1)
except Exception as e:
    print("a shape of 4 places for 3 numbers:", type(e).__name__, e)
