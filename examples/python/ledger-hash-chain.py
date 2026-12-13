from fastwsp.measure.ledger import Chain, Ledger, sha256, first_break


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

chain = Chain()
kept = [chain.append("evaluate", [("in.candidate", "x"), ("out.score", "5/8")])]
chain = Chain.resume(chain.head, chain.count)
kept += [chain.append("evaluate", [("in.candidate", "y"), ("out.score", "1/2")]), chain.end()]
same = "yes" if b"".join(kept) == ledger.bytes() else "no"
print(f"a chain kept as its head, resumed: {chain.count} records, the ledger's bytes: {same}")
