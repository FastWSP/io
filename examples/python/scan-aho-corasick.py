from fastwsp.ground.scan import Matcher, Names, hits_bytes, hits_digest, verify


# what the checker says of a list of hits: that it holds, or each reason it fails, a line each
def verdict(reasons):
    return "\n  ".join(["fails", *reasons]) if reasons else "holds"


# a line of a recipe, in ASCII so that an offset counts bytes and characters alike
line = "Cream the unsalted butter and brown sugar, then add flour and a pinch of salt"
text = line.encode()
# the names, each as bytes, in a table that may hold at most 100 nodes: it numbers them,
# and a hit names one by its number
given = ["butter", "brown sugar", "sugar", "flour", "salt"]
names = Names([name.encode() for name in given], 100)


def named(pattern):
    return names.name(pattern).decode()


# a hit written out: its start, its end and its name; and the names of a list of hits
def shown(hit):
    start, end, pattern = hit
    return f"[{start}, {end}) {named(pattern)}"


def which(hits):
    return ", ".join(named(pattern) for _, _, pattern in hits) or "none"


# a name stands where the byte on each side of it, if there is one, is outside the class:
# under the class of the letters, sugar stands inside brown sugar and ends it; find gives
# them all under a budget of 10 hits, and would refuse a line that held more
letters = b"abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ"
matcher = Matcher(names, letters)
hits = matcher.find(text, 10)
print(f"{len(hits)} hits in the line, by their end and then their start:")
for hit in hits:
    start, end, _ = hit
    piece = line[start:end]
    print(f'  {shown(hit)}: "{piece}"')
# as bytes: the line "hits 5", a space and a line feed, then each hit's three numbers,
# 8 bytes each, little-endian; the digest is the SHA-256 of those bytes
size = len(hits_bytes(hits))
digest = hits_digest(hits)
print(f"8 + 24 x {len(hits)} = {size} bytes, digest {digest[:16]}")
# with no class every occurrence stands: one more, salt inside unsalted
everywhere = Matcher(names, b"")
anywhere = everywhere.find(text, 10)
first = anywhere[0]
start, end, _ = first
between = f'between "{line[start - 1]}" and "{line[end]}"'
print(f"with no class, {len(anywhere)} hits: the first, {shown(first)}, {between}")

# the line in pieces of 32 bytes, the first cut inside brown sugar: under the class a hit
# is given by the push that reads the byte after it, or by the close
print("in pieces of 32 bytes, the state handed over as bytes after each:")
state = matcher.start()
joined = []
for at in range(0, len(text), 32):
    settled, read = matcher.push(state, text[at:at + 32], 10)
    joined += settled
    # the head line, the matcher's digest and three numbers, 64 bytes; the longest end of
    # the line read that begins a name; then a byte for each of the last 12 symbols read,
    # one more than the longest name, brown sugar
    data = matcher.state_bytes(state)
    state = matcher.read_state(data)
    piece, carried = line[at:at + read], data[64:-12].decode()
    print(f'  "{piece}": {which(settled)}; the state carries "{carried}"')
closed = matcher.close(state)
same = str(hits_digest(joined + closed) == digest).lower()
print(f"the close gives {which(closed)}; the hits joined, the same digest: {same}")

# a push stops before a byte whose hits would take its list past the budget, and says how
# many bytes it read: under a budget of 1, before the comma that settles two at once
held = matcher.start()
one, read = matcher.push(held, text, 1)
print(f'under a budget of 1: {which(one)}, {read} bytes read, before "{line[read]}"')
# the most hits one byte can settle: under a budget of at least that a push reads a byte
most = matcher.most_at_once()
two, more = matcher.push(held, text[read:], most)
print(f"under {most}, the most one byte can settle: {which(two)}, {more} bytes more")

# the checker trusts no matcher: it holds each hit against the text and the names, then
# counts the standing occurrences by a plain search
found = verdict(verify(names, letters, text, hits))
print(f"the hits found: {found}")
# without sugar, which ends brown sugar: each hit left is true; only the count fails
dropped = hits[:2] + hits[3:]
short = verdict(verify(names, letters, text, dropped))
print(f"without sugar: {short}")
# sugar, number 4 in byte order, where the text says flour: that hit fails on its own
forged = list(hits)
start, end, _ = hits[3]
forged[3] = (start, end, names.number(b"sugar"))
wrong = verdict(verify(names, letters, text, forged))
print(f"sugar for flour: {wrong}")
