from fastwsp import Refused
from fastwsp.measure.rank import (
    Collection, collection_bytes, collection_digest, collection_read
)


# what a refusal says, or that the thing was accepted
def refusal(run):
    try:
        run()
        return "accepted"
    except Refused as e:
        return f"{type(e).__name__}: {e}"


# the collection of some documents, added one at a time
def fold(documents):
    collection = Collection()
    for document in documents:
        collection.add(document)
    return collection


# a ledger field: a name, a space, its value's length in bytes, a line feed, the value
# and a line feed (every value here is ASCII, a byte a character)
def field(name, value):
    return f"{name} {len(value)}\n{value}\n"


# a small bookshop's books on two shelves, each the terms of its blurb by their index in
# this list, a term again for each time it occurs
terms = ["sea", "ship", "storm", "garden", "rose", "bee"]
upper = [[0, 1, 0], [1, 2, 1], [2, 0, 2]]
lower = [[3, 4, 4], [5, 3, 5], [0, 3, 3]]
named = ", ".join(f"{index} {term}" for index, term in enumerate(terms))
print(f"terms {named}")

# each shelf is counted where it stands and its counts written, to be carried
upper_counts = fold(upper)
lower_counts = fold(lower)
upper_bytes = collection_bytes(upper_counts)
lower_bytes = collection_bytes(lower_counts)
# where the two meet, each is read and the two merged
met = collection_read(upper_bytes)
lower_read = collection_read(lower_bytes)
met.merge(lower_read)
sizes = f"{len(upper_bytes)} and {len(lower_bytes)} bytes"
print(f"the two shelves' counts, written in {sizes}, read and merged where they meet")
# the digest is the SHA-256 of the bytes: the six books counted in one piece have the same
digest = collection_digest(met)
whole = fold(upper + lower)
same = str(collection_digest(whole) == digest).lower()
print(f"digest {digest[:16]}, the six counted in one piece the same: {same}")

# the record's fields: record collection; documents; length; then one term a term held,
# ascending by its index, as <index> <documents that contain it>
data = collection_bytes(met)
text = data.decode()
# no value here holds a line feed, so the lines pair up: name and length, value
lines = text.split("\n")
print(f"the record, {len(data)} bytes, a field a line, a line feed written \\n:")
for head, value in zip(lines[0::2], lines[1::2]):
    print(f"  {head}\\n{value}\\n")

# read trusts none of the bytes: a term in more documents than there are is refused
forged = text.replace(field("term", "1 2"), field("term", "1 7")).encode()
in_seven = refusal(lambda: collection_read(forged))
print(f"ship in 7 of the 6 books: {in_seven}")
# a value read is safe to go on with: at 2^64 - 1 documents and length, the most a count
# holds, one more document is refused as an overflow, and nothing is counted
most = str(2**64 - 1)
counts = field("documents", most) + field("length", most)
full = collection_read((field("record", "collection") + counts).encode())
before = collection_digest(full)
more = refusal(lambda: full.add([0]))
unchanged = str(collection_digest(full) == before).lower()
print(f"{most} documents and one more: {more}; unchanged: {unchanged}")
