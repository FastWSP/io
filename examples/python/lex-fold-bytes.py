from fastwsp import Refused
from fastwsp.ground.lex import (
    PunktFold, Splitter, punkt_fold_bytes, punkt_fold_digest, punkt_fold_read
)


# what a refusal says, or that the thing was accepted
def refusal(run):
    try:
        run()
        return "accepted"
    except Refused as e:
        return f"{type(e).__name__}: {e}"


# a fold takes only its full stop from these rules, their first terminator
splitter = Splitter.read(
    "splitter\nterminators . ! ?\nclosers \" ' )\nopeners \" ' (\nabbreviations\n"
    "initials no\nlist-markers\napostrophes '\njoiners . ,"
)
# a small surgery's notes of one day, in ASCII, a text each: three by noon, then two more
notes = [
    "Dr. Shaw saw Mrs. Hill at nine.",
    "Mrs. Hill went to St. Anne's for a scan.",
    "Dr. Shaw rang Dr. Rao at ten.",
    "Mr. Lee came in at two. Dr. Rao saw him.",
    "St. Anne's sent the scan back to Dr. Shaw.",
]
morning, afternoon = notes[:3], notes[3:]

# the front desk folds the morning's notes and writes the fold as its record: a field is
# a name, a space, its value's length in bytes, a line feed, the value and a line feed; no
# value here holds one, so each field is two lines, printed here on one, a line feed as \n
desk = PunktFold(splitter)
for note in morning:
    desk.add(note)
record = punkt_fold_bytes(desk)
text = record.decode()
lines = text.split("\n")
fields = (len(lines) - 1) // 2
print(f"the morning's record: {len(record)} bytes in {fields} fields, the first ten")
# the six fields every Punkt fold has, then a type field for each type held, ascending
# by its word: its tokens with a full stop, those without, and the word, lower-cased
for i in range(0, 20, 2):
    print(f"  {lines[i]}\\n{lines[i + 1]}\\n")

# the office reads the record and adds the afternoon's notes: the digest is that of the
# day's fold made in one piece. The cut is between two add calls, never inside a text
office = punkt_fold_read(record)
for note in afternoon:
    office.add(note)
day = PunktFold(splitter)
for note in notes:
    day.add(note)
digest = punkt_fold_digest(day)
same = str(punkt_fold_digest(office) == digest).lower()
print(f"the day folded in one piece: digest {digest[:16]}")
print(f"read in the office and gone on with, the same: {same}")
# decided as any fold is, it learns dr and st, and not mrs or mr, which score under 3/10
learnt = ", ".join(office.result().abbreviations())
print(f"learnt in the office: {learnt}")

# two parts, each written and read, merge to the digest of the whole
later = PunktFold(splitter)
for note in afternoon:
    later.add(note)
merged = punkt_fold_read(record)
part = punkt_fold_read(punkt_fold_bytes(later))
merged.merge(part)
alike = str(punkt_fold_digest(merged) == digest).lower()
print(f"the two parts' records read and merged, the same digest: {alike}")


# punkt_fold_read trusts none of the bytes. Each forged record has one value changed for
# another of the same length, so that its fields still read
def forged(old, new):
    return text.replace(old, new).encode()


# 6/20 is the threshold's number, not its one spelling: the fold read writes other bytes
spelt = refusal(lambda: punkt_fold_read(forged("3/10", "6/20")))
print(f"the threshold written 6/20: {spelt}")
# one of dr's tokens with a full stop moved to those without: periods is then not the sum
# of the types' tokens with a full stop, and the refusal names it
moved = refusal(lambda: punkt_fold_read(forged("3 0 dr", "2 1 dr")))
print(f"dr counted 2 times with a full stop and once without: {moved}")
