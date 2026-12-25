from fastwsp.ground.graph import Rows, rows_read, rows_record

rows = Rows(3, [(0, 1, 2), (0, 2, 1), (1, 0, 5)])
record = rows_record(rows)
assert record == b"record 4\nrows\nnodes 1\n3\nrow 7\n1 2 2 1\nrow 3\n0 5\nrow 0\n\n"
assert rows_read(record) == rows
