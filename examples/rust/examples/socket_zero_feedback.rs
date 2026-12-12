use fastwsp::ground::gate::Candidate;
use fastwsp::ground::net::Mode;
use fastwsp::ground::seed::Seed;
use fastwsp::host::socket::{Answer, Session, Setting};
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
    let host = |b| Host::new(&t, parts.clone(), Budget(b), None, Mode::Exact, None, None);

    let mut session = Session::start(Setting::Once, &task, host(0)?)?;
    let ticket = session.offer(&Candidate::from(&faulty));
    if let Err(e) = session.score(&ticket) {
        println!("tried the oracle: {}, {e}", e.name());
    }
    let out = session.submit(Answer::Edit("L3.b[0] = 1".into()))?;
    if let Verdict::Repair {
        recovery: Some(recovery),
        edit,
        full,
    } = out.verdict
    {
        println!("recovery {recovery}, edit {edit}, full {full}");
    }
    println!("calls {}", out.calls);
    if let Err(e) = Session::start(Setting::Once, &task, host(5)?) {
        println!("{}: {e}", e.name());
    }
    Ok(())
}
