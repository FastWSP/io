from fractions import Fraction

from fastwsp import Refused
from fastwsp.ground.fact import Store
from fastwsp.ground.scan import Names


# what a refusal says, or that the thing was accepted
def refusal(run):
    try:
        run()
        return "accepted"
    except Refused as e:
        return f"{type(e).__name__}: {e}"


# a walker's notes on the trees of a village green: a tree, what is said of it, a value,
# who said it and how sure they were, or that it is denied; the words are names of one
# table, numbered in byte order, and a note holds only their numbers
words = ["oak", "ash", "elm", "nest", "planted", "owl", "crow", "Ann", "Ben"]
names = Names([w.encode() for w in words], 64)


def no(word):
    return names.number(word.encode())


def word(n):
    return names.name(n).decode()


def note(tree, said, value, by, sure, denied=False):
    kind = "whole" if isinstance(value, int) else "name"
    value = value if isinstance(value, int) else no(value)
    return (no(tree), no(said), kind, value, denied, no(by), Fraction(sure))


def told(f):
    subject, relation, kind, value, denied, source, sureness = f
    value = value if kind == "whole" else word(value)
    say = "no " if denied else ""
    return f"{word(subject)} {say}{word(relation)} {value}, {word(source)} {sureness}"


# Ann's notes in the order she walked; a tree was planted in one year, so planted is a
# relation allowed one value a tree, and the store holds at most 5 notes
notes = [
    note("oak", "planted", 1890, "Ann", "3/4"),
    note("ash", "nest", "owl", "Ann", "1"),
    note("elm", "nest", "crow", "Ann", "2/3"),
    note("oak", "nest", "crow", "Ann", "1/2", True),
    note("ash", "planted", 1902, "Ann", "1/2"),
]
ann = Store(names, [no("planted")], 5)
added = " ".join(str(ann.insert(f)).lower() for f in notes)
again = str(ann.insert(notes[2])).lower()
print(f"{len(ann)} notes, each new: {added}; again: {again}")
# held in one order, whatever the order they came in: by tree, what is said, the value, a
# name before a year, denial and who said it, each by its number, and last the sureness:
# its numerator, then its denominator, in lowest terms
print("in the store's order:")
for i in range(len(ann)):
    print(f"  {i} {told(ann.get(i))}")
oak, planted = ann.range(no("oak")), ann.range(no("oak"), no("planted"))
print(f"the oak: places {oak[0]} to {oak[1] - 1}; its planting: place {planted[0]}")
# a note is all of its parts: the same with another sureness is another note
surer = notes[2][:6] + (Fraction(1),)
held, sure_of = str(ann.contains(notes[2])).lower(), str(ann.contains(surer)).lower()
print(f"held: {held}; sure of it: {sure_of}")

# the bytes: a line filled to a multiple of 8, the table's digest and count, the single
# relation, then 88 bytes a note; the same notes in another order, the same bytes
data = ann.bytes()
print(f'{len(data)} bytes, "{data[:9].decode()}", digest {ann.digest()[:16]}')
back = Store(names, [no("planted")], 5)
for f in reversed(notes):
    back.insert(f)
print(f"walked the other way: {str(back.digest() == ann.digest()).lower()}")
read = Store.read(data, names, 5)
print(f"read back: {str(read == ann).lower()}")

# refused: a tree no name of the table numbers, a sureness above 1, a sixth new note in a
# store of 5, and the bytes read over another table
pine = (len(names),) + notes[0][1:]
print(f"a tree with no name: {refusal(lambda: ann.insert(pine))}")
sure = notes[1][:5] + (no("Ben"), Fraction(3, 2))
print(f"sure beyond certain: {refusal(lambda: ann.insert(sure))}")
sixth = note("elm", "planted", 1875, "Ann", "1/4")
print(f"a sixth note: {refusal(lambda: ann.insert(sixth))}; still {len(ann)}")
other = Names([w.encode() for w in ["oak", "ash"]], 16)
print(f"another table: {refusal(lambda: Store.read(data, other, 5))}")
