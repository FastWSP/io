from fastwsp import Refused
from fastwsp.ground.scan import Names


# what a refusal says, or that the thing was accepted
def refusal(run):
    try:
        run()
        return "accepted"
    except Refused as e:
        return f"{type(e).__name__}: {e}"


# the u64 written little-endian at a place in some bytes
def le(data, at):
    return int.from_bytes(data[at:at + 8], "little")


# the stops of a village bus in the order it calls at them, in ASCII so that a character
# is a byte, as the names of a table that may hold at most 32 nodes
stops = ["Station", "Station Road", "Market", "Mill Lane", "Mill", "Millbrook"]
encoded = [stop.encode() for stop in stops]
table = Names(encoded, 32)
# a node for the root and one for every distinct prefix of a stop that is not empty
prefixes = {stop[:end] for stop in stops for end in range(1, len(stop) + 1)}
sizes = f"{len(table)} stops in {table.nodes()} nodes"
print(f"{sizes}: the root and {len(prefixes)} other prefixes")
# numbered from 0 in increasing byte order, a name before every longer name it begins: a
# space is byte 32, below every letter, so Mill Lane comes before Millbrook
names = [f"{i} {table.name(i).decode()}" for i in range(len(table))]
by_number = ", ".join(names)
print(f"by number: {by_number}")
# number is the inverse of name, whatever order the stops came in
as_given = ", ".join(f"{stop} {table.number(stop.encode())}" for stop in stops)
print(f"as given: {as_given}")
# none where there is no answer: no stop is numbered 6; Mil begins three but is not one
name = table.name(6)
six = "none" if name is None else name.decode()
number = table.number(b"Mil")
mil = "none" if number is None else number
print(f"the stop numbered 6: {six}; the number of Mil: {mil}")

# the longest stop that begins a text: of Station and Station Road, the longer; Mill, for
# Millpond Farm, since a name is bytes and not a word; and none for Mile End
print("the longest stop that begins each text:")
for text in ("Station Road North", "Millpond Farm", "Mile End"):
    longest = table.longest_prefix(text.encode())
    stop = "none" if longest is None else f"{longest} {table.name(longest).decode()}"
    print(f"  {text}: {stop}")

# its bytes: a head line of the count and the tail's length, padded with spaces so that it
# and its line feed fill a multiple of 8 bytes; two u64 a name, how many leading bytes it
# shares with the name before and how many more it has; then the tail, those further
# bytes in order, one for each node but the root
data = table.bytes()
head = data.index(b"\n") + 1
line = data[:head - 1].decode()
end = head + 16 * len(table)
pairs = [f"({le(data, at)}, {le(data, at + 8)})" for at in range(head, end, 16)]
listed = ", ".join(pairs)
tail = data[end:].decode()
size = f"{head} + 16 x {len(table)} + {len(tail)} = {len(data)} bytes"
print(f'{size}: the head "{line}" and its line feed,')
print(f"  the pairs {listed},")
print(f'  and the tail "{tail}"')
# on the way back the bus calls at them in reverse: the same bytes, and so the same
# digest, their SHA-256; Names.read reads only what bytes() writes
returning = Names(encoded[::-1], 32)
same_bytes = str(returning.bytes() == data).lower()
digest = table.digest()
same_digest = str(returning.digest() == digest).lower()
print(f"on the way back, the same bytes: {same_bytes}, the same digest: {same_digest}")
read = Names.read(data, 32)
same = str(read.digest() == digest).lower()
print(f"digest {digest[:16]}, read back the same: {same}")

# refused before the table is made: a stop of no bytes, Station given twice, and room for
# 31 nodes, one fewer than they need
empty = refusal(lambda: Names([*encoded, b""], 32))
twice = refusal(lambda: Names([*encoded, b"Station"], 32))
fewer = refusal(lambda: Names(encoded, 31))
print("a stop of no bytes, Station twice, and room for 31 nodes:")
for reason in (empty, twice, fewer):
    print(f"  {reason}")
