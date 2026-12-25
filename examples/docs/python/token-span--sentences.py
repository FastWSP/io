from fastwsp.ground.lex import Splitter
from fastwsp.ground.token import check_sentences, sentences

splitter = Splitter.read(
    "splitter\nterminators . ! ?\nclosers\nopeners\nabbreviations dr\ninitials no\n"
    "list-markers\napostrophes\njoiners"
)
text = "Dr. Lee came. It\nrained!\n\nDid it?"
found = sentences(splitter, text)
seen = [(text[t.start:t.end], t.label) for t in found.tokens()]
assert seen == [("Dr. Lee came.", 1), ("It\nrained!", 1), ("Did it?", 2)]
assert check_sentences(splitter, text, found)
