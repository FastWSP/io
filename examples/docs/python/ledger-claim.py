from fastwsp.measure.ledger import Claim, verify_claim

c = Claim(b"2 + 2 = 4", b"", "sum", "holds", [])
assert c.claim_bytes == 9
assert len(c.bytes()) == 355
assert c.digest() == "712b834b28c3c1f3eadfc220fef14df9c74a878524874b5d98723793364beec9"
# The record chained after ZERO is the claim's own bytes, which write prev as ZERO.
record = c.bytes()
assert verify_claim(record, b"2 + 2 = 4", b"", "sum", "holds", []) == []
assert verify_claim(record, b"2 + 2 = 5", b"", "sum", "holds", [])
