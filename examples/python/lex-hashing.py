from fastwsp.ground.lex import Vocabulary, fnv1a64, hashed_counts

tokens = ["bound", "branch", "bound", "drop", "win"]
# the hashing trick: one 64-bit FNV-1a hash of each token gives its slot and its sign; only the slots it touches are kept
print("fnv1a64('bound') =", fnv1a64(b"bound"))
print("signed, 8 slots:", ", ".join(f"{slot}:{n:+d}" for slot, n in hashed_counts(tokens, 8)))
print("unsigned, 8 slots:", ", ".join(f"{slot}:{n}" for slot, n in hashed_counts(tokens, 8, signed=False)))
print("2^16 slots:", ", ".join(f"{slot}:{n:+d}" for slot, n in hashed_counts(tokens, 2**16)))

# or counts over a vocabulary handed in, its own text and digest, with the tokens it does not hold counted
vocabulary = Vocabulary(["branch", "bound", "drop"])
counts, outside = vocabulary.counts(tokens)
print(f"over branch, bound, drop: {counts}, {outside} outside; digest {vocabulary.digest()[:16]}...")
