use fastwsp::ground::gate::Candidate;
use fastwsp::ground::net::Mode;
use fastwsp::ground::seed::Seed;
use fastwsp::make::data::{from_rule, split, MINIMUM};
use fastwsp::make::fault::{plant, Fault};
use fastwsp::measure::oracle::{Batch, Budget, Host};

fn main() -> Result<(), fastwsp::Error> {
    let t = from_rule("D5", None)?;
    let parts = split(&t, Seed(20261204), MINIMUM)?;
    let hot = Candidate::from(&plant(&t.reference, Fault::HotUnit { unit: 3 })?);
    let (batch, seed) = (Some(Batch::new(64)?), Some(Seed(20261204)));
    let mut batched = Host::new(&t, parts.clone(), Budget(5), batch, Mode::Exact, seed, None)?;
    let mut scores = Vec::new();
    for _ in 0..5 {
        scores.push(batched.aim().evaluate(&hot)?.0.unwrap().to_string());
    }
    println!("hot unit, 5 batches of 64: {}", scores.join(" "));
    let points = parts.aim.len();
    let mut whole = Host::new(&t, parts, Budget(1), None, Mode::Exact, None, None)?;
    println!(
        "hot unit, all {points} aim points: {}",
        whole.aim().evaluate(&hot)?.0.unwrap()
    );
    Ok(())
}
