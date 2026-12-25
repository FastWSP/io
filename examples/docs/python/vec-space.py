from fastwsp import Refused
from fastwsp.ground.vec import Space

hashed = Space(1024, "counts", "fnv1a64")
assert hashed.counts(["to", "be", "or", "not", "to", "be"]) == [(164, 3), (320, 2), (842, 1)]
signed = Space(1024, "counts", "fnv1a64-signed")
try:
    hashed.same(signed)
    raise AssertionError("two spaces of different digests were the same")
except Refused:
    pass
