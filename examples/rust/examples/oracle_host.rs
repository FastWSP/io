use fastwsp::ground::gate::Candidate;
use fastwsp::ground::net::Mode;
use fastwsp::ground::seed::Seed;
use fastwsp::make::data::{from_rule, split, MINIMUM};
use fastwsp::make::fault::{plant, Fault};
use fastwsp::measure::oracle::{Budget, Host};

fn main() -> Result<(), fastwsp::Error> {
    let t = from_rule("D5", None)?;
    let hot = plant(&t.reference, Fault::HotUnit { unit: 3 })?;
    let parts = split(&t, Seed(20261204), MINIMUM)?;
    let mut host = Host::new(&t, parts, Budget(5), None, Mode::Exact, None, None)?;
    let (score, _) = host.aim().evaluate(&Candidate::from(&hot))?;
    println!("aim part, hot unit: {}", score.unwrap());
    let word = |keeps: bool| if keeps { "yes" } else { "no" };
    println!(
        "keeps the reference over the hot unit: {}",
        word(host.keeps(&t.reference, &hot)?)
    );
    println!(
        "keeps the hot unit over the reference: {}",
        word(host.keeps(&hot, &t.reference)?)
    );
    println!("report part, hot unit: {}", host.report(&hot)?);
    if let Err(e) = host.report(&t.reference) {
        println!("report again: {} {e}", e.name());
    }
    println!("calls spent: {}", host.calls());
    Ok(())
}
