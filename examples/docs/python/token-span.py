from fastwsp.ground.lex import Splitter
from fastwsp.ground.token import Tokens, words

splitter = Splitter.read(
    "splitter\nterminators . ! ?\nclosers\nopeners\nabbreviations\ninitials no\n"
    "list-markers\napostrophes '\njoiners . ,"
)
text = "It's 2.5 m."
found = words(splitter, text)
# The labels cross as their numbers: 0 a gap, 1 a word, 2 a number.
labels = [piece.label for piece in found.pieces()]
assert labels == [1, 0, 2, 0, 1, 0]
# The text is ASCII, so a byte offset is a character's.
texts = [text[t.start:t.end] for t in found.tokens()]
assert texts == ["It's", "2.5", "m"]
# Byte 6 is in piece 2, the number; the bytes read back as the same value.
assert found.at(6) == 2
assert Tokens.read(found.bytes()) == found
