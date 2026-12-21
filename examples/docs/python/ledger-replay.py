from fastwsp.ground.text import render
from fastwsp.make.data import from_rule
from fastwsp.measure.ledger import replay, Session
from fastwsp.measure.oracle import Budget

answer = render(from_rule("D7").reference)
session = Session("D7", 1, Budget(2))
assert session.evaluate(answer)[0] == 1
session.evaluate("not a network")
ledger = session.finish()
# From the seed, the task, the settings and the answers, every byte is derived again.
assert replay(ledger.records) is None
cut = ledger.records[:-1]
assert replay(cut) == ("end", None)
