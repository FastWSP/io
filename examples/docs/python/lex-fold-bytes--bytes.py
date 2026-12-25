from fastwsp.ground.lex import (
    PunktContextFold, Splitter, punkt_context_fold_bytes, punkt_context_fold_digest,
    punkt_context_fold_read
)

splitter = Splitter.read(
    "splitter\nterminators . ! ?\nclosers \" ' )\nopeners \" ' (\nabbreviations\ninitials no\n"
    "list-markers\napostrophes '\njoiners . ,"
)
texts = ["We wrote to Acme Inc. about the bill.", "The bill was paid on 3. May."]
whole = PunktContextFold(splitter, ["inc"])
begun = PunktContextFold(splitter, ["inc"])
whole.add(texts[0])
whole.add(texts[1])
begun.add(texts[0])
# Written after the first text, read elsewhere, and gone on with.
carried = punkt_context_fold_read(punkt_context_fold_bytes(begun))
carried.add(texts[1])
# A fold is == only to itself: by one form, the same bytes are the same fold.
assert punkt_context_fold_bytes(carried) == punkt_context_fold_bytes(whole)
assert punkt_context_fold_digest(carried) == punkt_context_fold_digest(whole)
