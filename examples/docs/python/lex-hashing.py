from fastwsp.ground.lex import fnv1a64, hashed_counts

counts = hashed_counts(["to", "be", "or", "not", "to", "be"], 1024, False)
# Each token adds 1 to its slot, the FNV-1a hash of its bytes modulo the slots.
assert sum(n for _, n in counts) == 6
# "to" and "or" fall in one slot of the 1024: a collision, counted together.
assert fnv1a64(b"to") % 1024 == fnv1a64(b"or") % 1024
assert (fnv1a64(b"to") % 1024, 3) in counts
