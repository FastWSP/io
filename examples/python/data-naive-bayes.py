from fastwsp.ground.net import decide
from fastwsp.make.data import NaiveBayesFold

vocabulary = ["goal", "match", "team", "bread", "oven", "sugar"]
classes = ["sport", "food"]
sport = [[0, 1, 2], [0, 0, 2], [1, 2, 2], [0, 1]]
food = [[3, 4], [3, 5, 5], [4, 5, 3], [5, 4]]

# counted as a fold: documents a class and each term's occurrences a class, nothing else kept
fold = NaiveBayesFold(len(vocabulary), len(classes))
for d in sport:
    fold.add(d, 0)
for d in food:
    fold.add(d, 1)
print(f"documents {fold.documents}, tokens {fold.tokens}, 'goal' in sport {fold.count(0, 0)} times")

# log theta_c + sum N_t log theta_t|c, in base 2 at 16 places, the same bits on every platform
query = [0, 2, 4]  # goal, team, oven
s = fold.scores(query, 16)
print("scores for 'goal team oven':", s)
lead, n = s[0] - s[1], len(query)
print(f"sport leads by {lead} units; a lead past 2(1 + {n}) = {2 * (1 + n)} decides the real posterior")

# the same scores compiled into a one-layer network: decide chooses as the scores do
net = fold.network(16)
counts = [query.count(t) for t in range(len(vocabulary))]
print(f"compiled: {'-'.join(map(str, net.widths))} linear, it chooses {classes[decide(net, counts)]}")

# counted in two places and merged, the same fold; a word outside the vocabulary is counted aside
here, there = NaiveBayesFold(6, 2), NaiveBayesFold(6, 2)
for d in sport:
    here.add(d, 0)
for d in food:
    there.add(d, 1)
here.merge(there)
print("merged:", "the same fold" if here == fold else "different")
fold.add([0, 9], 0)
print(f"a document with a term past the vocabulary: {fold.outside} token counted aside")
