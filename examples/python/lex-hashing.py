from fastwsp.ground.lex import Vocabulary, fnv1a64, hashed_counts

tokens = ["bound", "branch", "bound", "drop", "win"]


def show(pairs, sign):
    return ", ".join(f"{slot}:{n:+d}" if sign else f"{slot}:{n}" for slot, n in pairs)


# the hashing trick: one 64-bit FNV-1a hash of each token gives its slot and its sign;
# only the slots it touches are kept
print("fnv1a64('bound') =", fnv1a64(b"bound"))
print("signed, 8 slots:", show(hashed_counts(tokens, 8), True))
print("unsigned, 8 slots:", show(hashed_counts(tokens, 8, signed=False), False))
print("2^16 slots:", show(hashed_counts(tokens, 2**16), True))

# or counts over a vocabulary handed in, its own text and digest,
# with the tokens it does not hold counted
vocabulary = Vocabulary(["branch", "bound", "drop"])
counts, outside = vocabulary.counts(tokens)
digest = vocabulary.digest()
print(f"over branch, bound, drop: {counts}, {outside} outside; digest {digest[:16]}...")
