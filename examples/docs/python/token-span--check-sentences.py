from fastwsp.ground.lex import Splitter
from fastwsp.ground.span import Span
from fastwsp.ground.token import Tokens, check_sentences, sentences

splitter = Splitter.read(
    "splitter\nterminators .\nclosers\nopeners\nabbreviations\ninitials no\n"
    "list-markers\napostrophes\njoiners"
)
text = "It came. It went."
assert check_sentences(splitter, text, sentences(splitter, text))
# Two sentences given as one are refused.
merged = Tokens("byte", 17, [Span(0, 17, 1)])
assert not check_sentences(splitter, text, merged)
