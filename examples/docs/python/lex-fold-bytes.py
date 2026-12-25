from fastwsp.ground.lex import (
    PunktFold, Splitter, punkt_fold_bytes, punkt_fold_digest, punkt_fold_read
)

splitter = Splitter.read(
    "splitter\nterminators . ! ?\nclosers \" ' )\nopeners \" ' (\nabbreviations\ninitials no\n"
    "list-markers\napostrophes '\njoiners . ,"
)
whole = PunktFold(splitter)
whole.add("Dr. Lee met Dr. Kay.")
whole.add("It rained.")
# Begun here, written, read elsewhere and gone on with: the same fold.
begun = PunktFold(splitter)
begun.add("Dr. Lee met Dr. Kay.")
data = punkt_fold_bytes(begun)
assert data.startswith(b"record 10\npunkt-fold\nstop 1\n.\n")
carried = punkt_fold_read(data)
carried.add("It rained.")
# A fold is == only to itself: by one form, the same bytes are the same fold.
assert punkt_fold_bytes(carried) == punkt_fold_bytes(whole)
assert punkt_fold_digest(carried) == punkt_fold_digest(whole)
