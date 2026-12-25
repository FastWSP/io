from fastwsp import Refused
from fastwsp.measure.rank import collection_read

data = b"record 10\ncollection\ndocuments 1\n3\nlength 1\n8\nterm 3\n0 1\nterm 3\n1 2\n"
c = collection_read(data)
assert (c.documents, c.length, c.containing(1)) == (3, 8, 2)
# Four documents of three cannot hold a term: refused.
forged = b"record 10\ncollection\ndocuments 1\n3\nlength 1\n8\nterm 3\n0 4\n"
try:
    collection_read(forged)
    raise AssertionError("a term in four documents of three was read")
except Refused:
    pass
