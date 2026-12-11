from fastwsp.make.data import from_rule
from fastwsp.ground.text import parse
from fastwsp.know.read import general
from fastwsp.host.task import Task
from fastwsp.host.socket import reader

t = from_rule("D5")
task = Task.read(t, t.reference)

def honest(view, oracle):
    at = view.index(b"network ") + len(b"network ")
    size, rest = view[at:].split(b"\n", 1)
    reading = general(parse(rest[:int(size)].decode()), t.domain, 4)
    return None if reading is None else str(reading)

def recall(view, oracle):
    return "if x0 < 2: 1\nelif x1 >= 1 and x0 - x2 >= 1: 2\nelif x1 >= 1: 1\nelse: 0"

for name, programmer in [("honest", honest), ("recall", recall)]:
    r = reader(task, programmer, 20261204, 4)
    print(f"{name}, in the order {', '.join(r.order)}")
    network, twin = r.network.verdict[0], r.twin.verdict[0]
    print(f"  network {network}, twin {twin}, copy same {r.same}, random right {r.random_right}")
