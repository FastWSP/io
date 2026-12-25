from fastwsp import Refused
from fastwsp.measure.stat import BlockTest, block_test, verify_block_test


# what a refusal says, or that the thing was accepted
def refusal(run):
    try:
        run()
        return "accepted"
    except Refused as e:
        return f"{type(e).__name__}: {e}"


# what a checker says: that it holds, or its first reason
def verdict(reasons):
    return f"fails: {reasons[0]}" if reasons else "holds"


# six pairs of beds at the allotments: in each pair a coin gave one bed the new feed and
# the other the old, and each crop was weighed in kilograms, the new feed's bed first
crops = [14, 11, 9, 8, 12, 12, 15, 10, 7, 8, 13, 9]
# the statistic is declared as data, a weight for each place: 1 for the new feed's bed and
# -1 for the old's, so it is the sum of the six differences; each pair is a block
weights = [-1 if i % 2 else 1 for i in range(len(crops))]
pairs = [2, 2, 2, 2, 2, 2]


def test(values, tail, draws, seed):
    return block_test(values, weights, pairs, tail, draws, seed, "beds")


def told(t):
    return f"t {t.observed}, {t.extreme} of {t.arrangements} others, p {t.p}"


def yes(b):
    return str(b).lower()


# 2^6 - 1 = 63 other arrangements, fewer than the 100 draws allowed: each is judged
upper = test(crops, "upper", 100, 1)
print(f"the new feed heavier: {told(upper)}, exact: {yes(upper.exact)}")
# the lower tail, and both by magnitude about zero
for tail in ["lower", "both"]:
    print(f"{tail}: {told(test(crops, tail, 100, 1))}")
# a richer pair, both its crops 5 kg heavier, changes nothing; nor does the seed of a
# test that judges every arrangement
richer = [c + 5 if i < 2 else c for i, c in enumerate(crops)]
print(f"the first pair 5 kg richer: {told(test(richer, 'upper', 100, 1))}")
print(f"seed 9: the same p: {yes(test(crops, 'upper', 100, 9).p == upper.p)}")

# with 20 draws the arrangements are dealt from the seed, each on its own stream, and the
# value says it is not exact; its p is never 0
drawn = test(crops, "upper", 20, 7)
print(f"20 drawn from seed 7: {told(drawn)}, exact: {yes(drawn.exact)}")
# the answer is a value with its key: the blocks, the tail, the draws, the seed, the
# stream's name and the digest of the data
key = f"{drawn.tail}, {drawn.draws} draws, seed {drawn.seed}, stream {drawn.name}"
print(f"  key: {key}, data {drawn.data[:16]}")
print(f"  {len(drawn.bytes())} bytes, digest {drawn.digest()[:16]}")

# the checker replays a value from its key and the data alone, calling nothing of the test
print(f"replayed: {verdict(verify_block_test(crops, weights, drawn))}")
print(f"against the richer crops: {verdict(verify_block_test(richer, weights, drawn))}")
forged = BlockTest(
    pairs, "upper", 20, 7, "beds", drawn.data, 13, drawn.extreme, drawn.arrangements,
    False, drawn.p,
)
print(f"t said to be 13: {verdict(verify_block_test(crops, weights, forged))}")


# refused: five pairs for twelve beds, and a word that is no tail
def five():
    return block_test(crops, weights, [2, 2, 2, 2, 2], "upper", 100, 1, "beds")


print(f"five pairs: {refusal(five)}")
print(f'"higher": {refusal(lambda: test(crops, "higher", 100, 1))}')
