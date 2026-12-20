from fractions import Fraction
from fastwsp.measure.rank import Collection

vocabulary = ["goal", "match", "team", "bread", "oven", "sugar"]
documents = [[0, 1, 2], [0, 0, 2], [1, 2, 2], [0, 1], [3, 4], [3, 5, 5], [4, 5, 3], [5, 4]]

# the collection is a fold of its counts: documents, their summed length, and the documents holding each term
collection = Collection()
for d in documents:
    collection.add(d)
print(f"{collection.documents} documents, {collection.length} tokens, {collection.terms} terms; 'goal' in {collection.containing(0)}")

# Robertson & Zaragoza (2009), equation 3.15: k1 = 6/5, b = 3/4, the logarithm in base 2 at 16 places;
# a score lies within 3 units a query term below the real one, the same on every platform
query = [0, 4]  # goal, oven
for i, score in collection.rank(query, documents, Fraction(6, 5), Fraction(3, 4), 16, 3):
    print(f"  document {i} ({' '.join(vocabulary[t] for t in documents[i])}): {score}, about {score / 2**16:.4f}")

# counted in two places and merged: the same collection
here, there = Collection(), Collection()
for d in documents[:3]:
    here.add(d)
for d in documents[3:]:
    there.add(d)
here.merge(there)
print("merged:", "the same collection" if here == collection else "different")
