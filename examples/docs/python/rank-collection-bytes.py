from fastwsp.measure.rank import (
    Collection, collection_bytes, collection_digest, collection_read
)

docs = [[0, 1, 1], [1, 2], [2, 2, 3]]
whole = Collection()
for d in docs:
    whole.add(d)
assert collection_bytes(whole) == (
    b"record 10\ncollection\ndocuments 1\n3\nlength 1\n8\n"
    b"term 3\n0 1\nterm 3\n1 2\nterm 3\n2 2\nterm 3\n3 1\n"
)
# Begun here, written, read elsewhere and gone on with: the same collection.
begun = Collection()
begun.add(docs[0])
carried = collection_read(collection_bytes(begun))
carried.add(docs[1])
carried.add(docs[2])
assert carried == whole
assert collection_digest(carried) == collection_digest(whole)
