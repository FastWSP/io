use fastwsp::measure::ledger::{first_break, hex, sha256, Chain, Ledger, Record};

fn check(records: &[Vec<u8>]) -> String {
    match first_break(records) {
        None => "the chain holds".to_string(),
        Some(at) => format!("breaks at record {at}"),
    }
}

fn evaluate(candidate: &str, score: &str) -> Record {
    let fields =
        [("in.candidate", candidate), ("out.score", score)].map(|(n, v)| (n, v.to_string()));
    Record::new("evaluate", "-", &fields)
}

fn main() -> Result<(), fastwsp::Error> {
    let mut ledger = Ledger::new();
    for (candidate, score) in [("x", "5/8"), ("y", "1/2")] {
        ledger.append(&evaluate(candidate, score))?;
    }
    ledger.end()?;
    let mut records = ledger.records().to_vec();
    print!("{}", String::from_utf8_lossy(&records[1]));
    println!("sha256 of record 0: {}", hex(&sha256(&records[0])));
    println!("head: {}", ledger.head());
    println!("{}", check(&records));
    let changed = String::from_utf8_lossy(&records[0]).replace("5/8", "3/4");
    records[0] = changed.into_bytes();
    println!("record 0 changed: {}", check(&records));

    let mut chain = Chain::new();
    let mut kept = chain.append(&evaluate("x", "5/8"))?;
    let mut chain = Chain::resume(chain.head(), chain.count())?;
    kept.extend(chain.append(&evaluate("y", "1/2"))?);
    kept.extend(chain.end()?);
    let same = if kept == ledger.bytes() { "yes" } else { "no" };
    let count = chain.count();
    println!("a chain kept as its head, resumed: {count} records, the ledger's bytes: {same}");
    Ok(())
}
