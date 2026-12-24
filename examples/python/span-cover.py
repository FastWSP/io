from fastwsp import Refused
from fastwsp.ground.span import Span, check_cover, cover


# what a refusal says, or that the thing was accepted
def refusal(run):
    try:
        run()
        return "accepted"
    except Refused as e:
        return f"{type(e).__name__}: {e}"


# a label is a number whose meaning is the caller's: this program names its three here
kinds = ["name", "place", "quotation"]
name, place, quotation = 0, 1, 2
# one line, in ASCII so that a position counts bytes, characters and UTF-16 units alike
line = "Tom wrote 'meet me at Paddington' and took the train to Bath."
# the marks two readers made on it, each a stretch [start, end) and a label: both
# marked the name, and one took the quote marks into the quotation and the other did not
first = [Span(0, 3, name), Span(10, 33, quotation), Span(56, 60, place)]
second = [Span(22, 32, place), Span(0, 3, name), Span(11, 32, quotation)]
marks = first + second

# the cover cuts the line where its set of labels changes, and nowhere else: each run, in
# order, has the labels of the marks that contain its positions, and a gap has none
both = cover(len(line), marks)
print(f"{len(marks)} marks over {both.length} positions: {both.count} runs")
pieces = []
for run in both.runs():
    piece = line[run.start:run.end]
    names = [kinds[label] for label in run.labels]
    carried = "gap" if not names else ", ".join(names)
    print(f'  [{run.start}, {run.end}) {carried}: "{piece}"')
    pieces.append(piece)
# every position lies in exactly one run, so the pieces joined are the line
whole = str("".join(pieces) == line).lower()
print(f"the pieces joined are the line: {whole}")

# its bytes: the head line "span-cover 1", then the length, the number of runs and
# each run's start, end and number of labels, 8 bytes each, and its labels, 4 bytes each
size = len(both.bytes())
digest = both.digest()
print(f"{size} bytes, digest {digest[:16]}")
# the digest is the SHA-256 of the bytes, and the order the marks come in changes neither
turned = cover(len(line), second + first)
same = str(turned.digest() == digest).lower()
print(f"with the second reader's marks first, the same digest: {same}")

# checked apart: the checker makes each label's union by a sort and a merge of its own,
# and calls nothing of the method that made the cover
checked = str(check_cover(len(line), marks, both)).lower()
print(f"checked against the {len(marks)} marks: {checked}")
# the first reader's cover does not carry the place the second marked in the quotation
alone = cover(len(line), first)
other = str(check_cover(len(line), marks, alone)).lower()
print(f"the first reader's cover, {alone.count} runs, against all the marks: {other}")

# a stretch is given start first: the quotation given end first is refused
backwards = refusal(lambda: Span(32, 11, quotation))
print(f"given end first: {backwards}")
