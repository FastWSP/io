from fastwsp.measure.stat import TwoWayFold, two_way

# one score for each seed (row) under each of three arms (column), Fisher's (1925, §42) layout
table = [[12, 15, 9], [14, 18, 10], [11, 16, 8], [13, 17, 12]]
t = two_way(table)
print(f"{t.rows} rows by {t.columns} columns")
for part, ss, df, ms in [("columns", t.ss_columns, t.df_columns, t.ms_columns), ("rows", t.ss_rows, t.df_rows, t.ms_rows),
                         ("remainder", t.ss_remainder, t.df_remainder, t.ms_remainder)]:
    print(f"  {part:<9} sum of squares {ss}, {df} degrees of freedom, mean square {ms}")
print(f"  total     sum of squares {t.ss_total}, {t.df_total} degrees of freedom")
print(f"the arms against the remainder: {t.f_columns}, about {float(t.f_columns):.3f}; the seeds: {t.f_rows}")

# a row at a time, in any order, split and merged: one sum a column is all it keeps
a, b = TwoWayFold(3), TwoWayFold(3)
for row in table[:1]:
    a.add_row(row)
for row in reversed(table[1:]):
    b.add_row(row)
a.merge(b)
print("as a fold, split and merged:", "the same" if a.result() == t else "different")
