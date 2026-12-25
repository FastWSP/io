from fastwsp.ground.lex import Splitter
from fastwsp.ground.token import check_words, words

splitter = Splitter.read(
    "splitter\nterminators . ! ?\nclosers\nopeners\nabbreviations\ninitials no\n"
    "list-markers\napostrophes '\njoiners . ,"
)
text = "1,000.5x"
found = words(splitter, text)
# Two tokens that abut: a number, then a word, the labels as their numbers, 2 and 1.
seen = [(p.start, p.end, p.label) for p in found.pieces()]
assert seen == [(0, 7, 2), (7, 8, 1)]
assert check_words(splitter, text, found)
