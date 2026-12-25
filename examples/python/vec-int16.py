from fractions import Fraction

from fastwsp import Refused
from fastwsp.ground.vec import Int8Vectors, Int16Vectors


# what a refusal says, or that the thing was accepted
def refusal(run):
    try:
        run()
        return "accepted"
    except Refused as e:
        return f"{type(e).__name__}: {e}"


# an exact number as a decimal to four places, rounded down, or up where asked
def decimal(x, up=False):
    p, q = Fraction(x).numerator, Fraction(x).denominator
    n = (p * 10000 + (q - 1 if up else 0)) // q
    return f"{n // 10000}.{n % 10000:04d}"


# the bakery's three loaves, each its grams of flour and of salt: the baker's own, the
# school's and the tea room's; which is nearest the baker's in its share of salt?
loaves = [1000, 4, 1000, 5, 1000, 2]
names = ["the baker's", "the school's", "the tea room's"]
wide = Int16Vectors.from_i64(2, loaves)
narrow = Int8Vectors.from_i64(2, loaves)
for i, name in enumerate(names):
    m, e = wide.scale(i)
    codes = f"int16 codes {' '.join(map(str, wide.row(i)))}, scale {m}·2^{e}"
    print(f"{name}: {codes}; int8 codes {' '.join(map(str, narrow.row(i)))}")


# the cosine with the baker's loaf at 30 binary places: in 16 bits the school's is the
# nearer, as it truly is; in 8 bits its codes are the baker's, and its cosine is exactly 1
def told(v):
    return ", ".join(f"{names[i]} {c}" for i, c in enumerate(v.cosines(0, v, 30)))


print("cosines with the baker's at 30 places")
print(f"  in 16 bits: {told(wide)}")
print(f"  in 8 bits: {told(narrow)}")

# the baker's and the school's: the similarity the codes give, exact, and how far it may
# lie from the true 1000020, rounded up; the 16-bit bound is at most the 8-bit one
sim, bound = wide.similarity(0, wide, 1), wide.bound(0, wide, 1)
print(f"similarity {decimal(sim)}, within {decimal(bound, True)}")
sim8, bound8 = narrow.similarity(0, narrow, 1), narrow.bound(0, narrow, 1)
print(f"  in 8 bits: {decimal(sim8)}, within {decimal(bound8, True)}")

# the codes as bytes and their digest, read back, and the same loaves given as pairs
size = f"{len(wide.bytes())} bytes, digest {wide.digest()[:16]}"
back = str(Int16Vectors.read(wide.bytes()).digest() == wide.digest()).lower()
print(f"the loaves: {size}; read back the same: {back}")
rows = [[(0, 1000), (1, salt)] for salt in [4, 5, 2]]
pairs = Int16Vectors.from_sparse(2, rows)
print(f"  given as pairs, the same digest: {str(pairs.digest() == wide.digest()).lower()}")

# refused: a loaf missing its salt, a weight that is not finite, a loaf of three numbers
# set beside the baker's, and the cosine of a loaf of nothing
three = Int16Vectors.from_i64(3, [1000, 4, 2])
empty = Int16Vectors.from_i64(2, [0, 0, 1000, 4])
five = [1000, 4, 1000, 5, 1000]
print(f"five numbers: {refusal(lambda: Int16Vectors.from_i64(2, five))}")
print(f"endless salt: {refusal(lambda: Int16Vectors.from_f64(2, [1000.0, float('inf')]))}")
print(f"three numbers: {refusal(lambda: wide.code_dot(0, three, 0))}")
print(f"nothing: {refusal(lambda: empty.cosine(0, empty, 1, 30))}")
