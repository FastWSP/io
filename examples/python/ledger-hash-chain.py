from fastwsp.measure.ledger import Ledger, sha256, first_break


def check(records):
    at = first_break(records)
    return "the chain holds" if at is None else f"breaks at record {at}"


ledger = Ledger()
for candidate, score in [("x", "5/8"), ("y", "1/2")]:
    ledger.append("evaluate", [("in.candidate", candidate), ("out.score", score)])
ledger.end()
records = ledger.records
print(records[1].decode(), end="")
print("sha256 of record 0:", sha256(records[0]))
print("head:", ledger.head)
print(check(records))
records[0] = records[0].replace(b"5/8", b"3/4")
print("record 0 changed:", check(records))
