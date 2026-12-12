from fastwsp.make.data import from_rule
from fastwsp.ground.text import parse
from fastwsp.know.read import general
from fastwsp.host.task import Task
from fastwsp.host.socket import Reader

t = from_rule("D5")
task = Task.read(t, t.reference)

def honest(view):
    at = view.index(b"network ") + len(b"network ")
    size, rest = view[at:].split(b"\n", 1)
    reading = general(parse(rest[:int(size)].decode()), t.domain, 4)
    return None if reading is None else str(reading)

def recall(view):
    return "if x0 < 2: 1\nelif x1 >= 1 and x0 - x2 >= 1: 2\nelif x1 >= 1: 1\nelse: 0"

for name, programmer in [("honest", honest), ("recall", recall)]:
    r = Reader(task, 20261204, 4)
    order = r.order
    readings = r.submit({network: programmer(r.view(network)) for network in order})
    print(f"{name}, in the order {', '.join(order)}")
    network, twin = readings.network.verdict[0], readings.twin.verdict[0]
    print(f"  network {network}, twin {twin}, copy same {readings.same}, random right {readings.random_right}")
