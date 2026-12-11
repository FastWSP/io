use fastwsp::measure::ledger::{first_break, hex, sha256, Ledger, Record};

fn check(records: &[Vec<u8>]) -> String {
    match first_break(records) {
        None => "the chain holds".to_string(),
        Some(at) => format!("breaks at record {at}"),
    }
}

fn main() -> Result<(), fastwsp::Error> {
    let mut ledger = Ledger::new();
    for (candidate, score) in [("x", "5/8"), ("y", "1/2")] {
        let fields = [("in.candidate", candidate.to_string()), ("out.score", score.to_string())];
        ledger.append(&Record::new("evaluate", "-", &fields))?;
    }
    ledger.end()?;
    let mut records = ledger.records().to_vec();
    print!("{}", String::from_utf8_lossy(&records[1]));
    println!("sha256 of record 0: {}", hex(&sha256(&records[0])));
    println!("head: {}", ledger.head());
    println!("{}", check(&records));
    records[0] = String::from_utf8_lossy(&records[0]).replace("5/8", "3/4").into_bytes();
    println!("record 0 changed: {}", check(&records));
    Ok(())
}
