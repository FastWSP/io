use fastwsp::ground::net::Mode;
use fastwsp::ground::seed::Seed;
use fastwsp::ground::text::{render, Digits, Layout};
use fastwsp::make::data::from_rule;
use fastwsp::make::fault::{plant, Fault};
use fastwsp::measure::ledger::{replay, Divergence, Session};
use fastwsp::measure::oracle::{Batch, Budget};

fn show(d: Option<Divergence>) -> String {
    match d {
        None => "every byte reproduced".to_string(),
        Some(Divergence::NoEnd) => "no end".to_string(),
        Some(Divergence::At { record, field }) => format!("record {record}, field {field}"),
    }
}

fn main() -> Result<(), fastwsp::Error> {
    let t = from_rule("D5", None)?;
    let reference = render(&t.reference, Layout::Dense, Digits::Exact);
    let hot = render(
        &plant(&t.reference, Fault::HotUnit { unit: 3 })?,
        Layout::Dense,
        Digits::Exact,
    );
    let mut session = Session::new(
        "D5",
        Seed(20261204),
        Budget(2),
        Some(Batch::new(8)?),
        Mode::Exact,
    )?;
    println!("reference: {}", session.evaluate(&reference)?.0.unwrap());
    println!("hot unit: {}", session.evaluate(&hot)?.0.unwrap());
    println!("report: {}", session.report(&reference)?);
    let mut records = session.finish().records().to_vec();
    println!(
        "{} records, replayed: {}",
        records.len(),
        show(replay(&records))
    );
    println!(
        "the end cut off: {}",
        show(replay(&records[..records.len() - 1]))
    );
    let before = String::from_utf8_lossy(&records[2]);
    let changed = before.replace("out.score 3\n1/2\n", "out.score 3\n3/4\n");
    records[2] = changed.into_bytes();
    println!("a score changed: {}", show(replay(&records)));
    Ok(())
}
