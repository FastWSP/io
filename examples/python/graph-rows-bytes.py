from fastwsp import Refused
from fastwsp.ground.graph import Rows, rows_digest, rows_read, rows_record


# what a refusal says, or that the thing was accepted
def refusal(run):
    try:
        run()
        return "accepted"
    except Refused as e:
        return f"{type(e).__name__}: {e}"


# how often each of four players passed the ball to another in a game, given in no order
# as (from, to, times): Dee passed to no one
players = ["Ann", "Ben", "Cy", "Dee"]
passes = [(0, 2, 5), (0, 1, 3), (2, 1, 6), (1, 3, 4), (0, 3, 1), (1, 0, 2), (2, 0, 1)]
rows = Rows(len(players), passes)
nodes = ", ".join(f"{node} {name}" for node, name in enumerate(players))
edges = f"{rows.edges} edges, each a player's passes to another"
print(f"{rows.nodes} nodes, {nodes}; {edges}")

# the record's fields: record rows; nodes; then one row a node, node 0 first, each edge as
# <target> <weight>, ascending by target and joined by spaces; Dee's is empty
record = rows_record(rows)
text = record.decode()
# a ledger field is a name, a space, its value's length in bytes, a line feed, the value
# and a line feed; no value here holds one, so the lines pair up: name and length, value
lines = text.split("\n")
print(f"the record, {len(record)} bytes, a field a line, a line feed written \\n:")
for head, value in zip(lines[0::2], lines[1::2]):
    print(f"  {head}\\n{value}\\n")

# the digest is the record's SHA-256, in hex; read back, the record gives the same rows
digest = rows_digest(rows)
back = rows_read(record)
same = str(back == rows and rows_digest(back) == digest).lower()
print(f"digest {digest[:16]}, read back the same rows: {same}")
# the totals and the shares are not written: the rows read work them out from the weights
targets, weights = back.row(0)
passed = ", ".join(f"{players[v]} {w}" for v, w in zip(targets, weights))
total = f"{back.total(0)} in all, {back.share(0, 2)} to Cy"
print(f"read back, Ann passed to {passed}: {total}")

# 34 bytes that name 4294967295 nodes and hold no row: the row fields are counted, and
# each row judged, before the rows are built, so nothing of that size is asked for
short = b"record 4\nrows\nnodes 10\n4294967295\n"
unbuilt = refusal(lambda: rows_read(short))
print(f"{len(short)} bytes: {unbuilt}")
# each row is judged as it is read: Ben's 4 passes to Dee forged as 4 to a fifth, node 4
forged = text.replace("0 2 3 4", "0 2 4 4").encode()
to_fifth = refusal(lambda: rows_read(forged))
print(f"Ben to node 4: {to_fifth}")
# last, the rows read are written again and compared: 4 nodes spelt 04 do not write back
spelt = text.replace("nodes 1\n4\n", "nodes 2\n04\n").encode()
respelt = refusal(lambda: rows_read(spelt))
print(f"nodes spelt 04: {respelt}")
