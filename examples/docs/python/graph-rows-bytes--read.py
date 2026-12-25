from fastwsp import Refused
from fastwsp.ground.graph import rows_read

rows = rows_read(b"record 4\nrows\nnodes 1\n2\nrow 3\n1 7\nrow 0\n\n")
assert (rows.nodes, rows.edges, rows.total(0)) == (2, 1, 7)
# A record that names more nodes than it holds rows is refused before anything is built.
try:
    rows_read(b"record 4\nrows\nnodes 10\n4294967295\n")
    raise AssertionError("a record that names more nodes than it holds rows was read")
except Refused:
    pass
