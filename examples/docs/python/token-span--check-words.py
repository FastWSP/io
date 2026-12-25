from fastwsp.ground.lex import Splitter
from fastwsp.ground.span import Span
from fastwsp.ground.token import Tokens, check_words, words

splitter = Splitter.read(
    "splitter\nterminators .\nclosers\nopeners\nabbreviations\ninitials no\n"
    "list-markers\napostrophes\njoiners"
)
assert check_words(splitter, "to be", words(splitter, "to be"))
# One token over the whole text is not its words; a word's label is 1.
forged = Tokens("byte", 5, [Span(0, 5, 1)])
assert not check_words(splitter, "to be", forged)
