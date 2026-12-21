from fastwsp.measure.ledger import first_break, Ledger

ledger = Ledger()
ledger.append("note", [("text", "first")])
ledger.append("note", [("text", "second")])
ledger.end()
assert len(ledger.records) == 3
assert first_break(ledger.records) is None
# Change one byte of the first record, and the second no longer chains to it.
records = list(ledger.records)
at = records[0].index(b"first")
records[0] = records[0][:at] + b"F" + records[0][at + 1:]
assert first_break(records) == 1
