from fastwsp.ground.lex import Splitter
from fastwsp.ground.span import Span, UnitIndex
from fastwsp.ground.token import Tokens, check_words, sentences, words


def truth(value):
    return str(value).lower()


# a splitter's rules: where a sentence ends, mr. an abbreviation, an apostrophe inside a
# word, and a full stop or a comma inside a number
splitter = Splitter.read(
    "splitter\nterminators . ! ?\nclosers\nopeners\nabbreviations mr\ninitials no\n"
    "list-markers\napostrophes '\njoiners . ,"
)
# a page of a garden diary in two paragraphs, a line ending inside a sentence
page = (
    "Frost came early, after 3 mild nights. Mr. Hale's dahlias\nwere lost by morning.\n\n"
    "Next spring 🌱: café chairs out, and no talk of frost."
)

# the words and the sentences of the page as pieces that tile it, counted in bytes of
# UTF-8; a word is labelled 1, a number 2, a gap 0, and a sentence carries its paragraph
found = words(splitter, page)
said = sentences(splitter, page)


def labelled(tokens, label):
    return sum(1 for p in tokens.pieces() if p.label == label)


word, number, gap = (labelled(found, label) for label in (1, 2, 0))
print(f"{found.count} pieces: {word} words, {number} number, {gap} gaps")
paragraphs = " ".join(str(p.label) for p in said.tokens())
print(f"{len(said.tokens())} sentences, in paragraphs {paragraphs}")

# a piece's text, cut from the page's bytes
data = page.encode()


def text(p):
    return data[p.start:p.end].decode()


# each frost, where it stands, and the sentence that holds the byte it starts at
def is_frost(p):
    return text(p).lower() == "frost"


frosts = [i for i, p in enumerate(found.pieces()) if is_frost(p)]
for i in frosts:
    p = found.piece(i)
    at = said.at(p.start)
    nth = sum(1 for s in said.pieces()[: at + 1] if s.label != 0)
    paragraph = said.piece(at).label
    where = f"sentence {nth}, paragraph {paragraph}"
    print(f"frost at bytes {p.start} to {p.end}: {where}")
# a sentence's text, its line end read as one space: the sentence of byte 60
sixty = text(said.piece(said.at(60))).replace("\n", " ")
print(f"the sentence of byte 60: {sixty}")

# the same pieces in scalar values and in UTF-16 units, by an index of the page: the
# seedling takes 4 bytes, 1 scalar value and 2 UTF-16 units, and the é of café 2 bytes
index = UnitIndex(page, 16)
scalar = found.convert(page, index, "scalar")
utf16 = found.convert(page, index, "utf16")
last = frosts[-1]


def ends(tokens):
    return f"{tokens.piece(last).start} to {tokens.piece(last).end}"


print(f"the last frost: bytes {ends(found)}, scalar values {ends(scalar)}")
print(f"  UTF-16 units {ends(utf16)}")
# each frost marked, the page cut at offsets in the language's own unit: bytes in Rust,
# scalar values in Python and UTF-16 units in JavaScript
own = [page[p.start:p.end] for p in scalar.pieces()]
marked = "".join(f"[{piece}]" if i in frosts else piece for i, piece in enumerate(own))
print(f"marked:\n{marked}")

# the words' bytes: a line, the unit, the length and the count, then 12 bytes a piece
written = found.bytes()
print(f"{len(written)} bytes, digest {found.digest()[:16]}")
print(f"  read back the same: {truth(Tokens.read(written) == found)}")
# the checker calls the splitter, never words, and holds each token to its word
relabel = [Span(p.start, p.end, 1 if p.label == 2 else p.label) for p in found.pieces()]
forged = Tokens("byte", found.length, relabel)
held = truth(check_words(splitter, page, found))
relabelled = truth(check_words(splitter, page, forged))
print(f"checked: {held}; the number 3 labelled a word: {relabelled}")
