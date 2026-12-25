from fastwsp import Refused
from fastwsp.measure.ledger import Claim, Ledger, verify_claim


# what a refusal says, or that the thing was accepted
def refusal(run):
    try:
        run()
        return "accepted"
    except Refused as e:
        return f"{type(e).__name__}: {e}"


# what a checker says: that it holds, or its first reason
def verdict(reasons):
    return f"fails: {reasons[0]}" if reasons else "holds"


# the village show's weigh-in: an entry's claim is a line of text, its certificate the
# scale's ticket; the steward checked it apart, and only the verdict is handed in
scale = "the steward's scale"
claim = b"marrow, entry 7: 4.2 kg"
ticket = b"scale 2 at 10:40: 4.21 kg"
marrow = Claim(claim, ticket, scale, "holds", [])
print(f"the marrow: {marrow.verdict}, {len(marrow.reasons)} reasons")


# the record keeps each one's SHA-256 and length, not its bytes
def kept(digest, n):
    return f"{digest[:16]}, {n} bytes"


print(f"  claim {kept(marrow.claim, marrow.claim_bytes)}")
print(f"  ticket {kept(marrow.certificate, marrow.certificate_bytes)}")
record = marrow.bytes()
shape = f"{marrow.kind}, {len(marrow.fields())} fields, {len(record)} bytes"
print(f"  record: {shape}, digest {marrow.digest()[:16]}")
# so a ticket of a million bytes makes the record longer only by the digits of its length
long = Claim(claim, bytes(1000000), scale, "holds", [])
print(f"  with a ticket of 1000000 bytes: {len(long.bytes())} bytes")

# the three other verdicts, none folded into another: refused with its reasons,
# unevaluated with the words of the refusal the checker met, and nothing, with no reason
onion = Claim(
    b"onion, entry 3: the heaviest of its class", b"entries 1 to 5 weighed",
    scale, "refused", ["entry 5 is heavier: 1.31 kg, not 1.27 kg"],
)
pumpkin = Claim(
    b"pumpkin, entry 9: 31 kg", b"",
    scale, "unevaluated", ["OutsideDomain: a weight is not defined here: above 30 kg"],
)
leeks = Claim(
    b"leeks: the longest of the class", b"", scale, "nothing", [],
)
for name, c in [("onion", onion), ("pumpkin", pumpkin), ("leeks", leeks)]:
    print(f"the {name}: {c.verdict}{f': {c.reasons[0]}' if c.reasons else ''}")

# each record chains like any other, by its kind and its fields; with the marrow's alone
# the ledger's head is the record's own digest
ledger = Ledger()
for c in [marrow, onion, pumpkin, leeks]:
    ledger.append(c.kind, c.fields())
print(f"the show's ledger: {len(ledger)} records, head {ledger.head[:16]}")
alone = Ledger()
alone.append(marrow.kind, marrow.fields())
same = str(alone.head == marrow.digest()).lower()
print(f"  the marrow's alone: head is its digest: {same}")

# checking the check: the record against the bytes brought again, the checker's name,
# the verdict and the reasons; swap two digits of the ticket and it no longer holds
again = verify_claim(record, claim, ticket, scale, "holds", [])
print(f"the marrow's record: {verdict(again)}")
swapped = b"scale 2 at 10:40: 4.12 kg"
other = verify_claim(record, claim, swapped, scale, "holds", [])
print(f"  against a ticket with two digits swapped: {verdict(other)}")
refused = verify_claim(record, claim, ticket, scale, "refused", ["too light"])
print(f"  read as refused: {verdict(refused)}")

# refused: holds with a reason, a checker with no name, and a word that is no verdict
close = refusal(lambda: Claim(claim, ticket, scale, "holds", ["close"]))
print(f"holds with a reason: {close}")
print(f"no checker: {refusal(lambda: Claim(claim, ticket, '', 'holds', []))}")
print(f'"maybe": {refusal(lambda: Claim(claim, ticket, scale, "maybe", []))}')
