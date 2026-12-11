use fastwsp::ground::gate::Candidate;
use fastwsp::ground::net::Mode;
use fastwsp::ground::seed::Seed;
use fastwsp::host::socket::{once, Answer, Oracle};
use fastwsp::host::task::{Task, Verdict};
use fastwsp::make::data::{from_rule, split, MINIMUM};
use fastwsp::make::fault::{plant, Fault};
use fastwsp::measure::oracle::{Budget, Host};
use fastwsp::Error;

fn main() -> Result<(), Error> {
    let t = from_rule("D5", None)?;
    let parts = split(&t, Seed(20261204), MINIMUM)?;
    let faulty = plant(&t.reference, Fault::OutputBias { row: 0 })?;
    let task = Task::repair(&t, &faulty, 0, &parts)?;

    let mut blind = |_: &[u8], oracle: &mut dyn Oracle| {
        if let Err(e) = oracle.evaluate(&Candidate::from(&faulty)) {
            println!("tried the oracle: {}, {e}", e.name());
        }
        Answer::Edit("L3.b[0] = 1".into())
    };
    let mut host = Host::new(&t, parts.clone(), Budget(0), None, Mode::Exact, None, None)?;
    let out = once(&task, &mut blind, &mut host)?;
    if let Verdict::Repair {
        recovery: Some(recovery),
        edit,
        full,
    } = out.verdict
    {
        println!("recovery {recovery}, edit {edit}, full {full}");
    }
    println!("calls {}", out.calls);
    let mut five = Host::new(&t, parts, Budget(5), None, Mode::Exact, None, None)?;
    if let Err(e) = once(&task, &mut blind, &mut five) {
        println!("{}: {e}", e.name());
    }
    Ok(())
}
