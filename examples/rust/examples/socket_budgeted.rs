use fastwsp::ground::edit::apply;
use fastwsp::ground::gate::Candidate;
use fastwsp::ground::net::Mode;
use fastwsp::ground::seed::Seed;
use fastwsp::host::socket::{budgeted, Answer, Oracle};
use fastwsp::host::task::{Task, Verdict};
use fastwsp::make::data::{from_rule, split, MINIMUM};
use fastwsp::make::fault::{plant, Fault};
use fastwsp::measure::oracle::{Budget, Host};
use fastwsp::Error;

fn main() -> Result<(), Error> {
    let t = from_rule("D5", None)?;
    let parts = split(&t, Seed(20261204), MINIMUM)?;
    let hot = plant(&t.reference, Fault::HotUnit { unit: 3 })?;
    let task = Task::repair(&t, &hot, 5, &parts)?;
    let edits = [
        "L1.b[3] = 0",
        "L1.W[3, :] *= 0\nL1.b[3] = 0",
        "L1.W[3, :] *= 1/20\nL1.b[3] *= 1/20",
    ];

    let mut programmer = |_: &[u8], oracle: &mut dyn Oracle| {
        let mut scores = Vec::new();
        for edit in edits {
            let net = Candidate::from(&apply(&hot, edit).expect("the edit applies"));
            scores.push(oracle.evaluate(&net).expect("a call is left").0);
        }
        let shown: Vec<String> = scores.iter().flatten().map(|s| s.to_string()).collect();
        println!("aim scores {}", shown.join(" "));
        let best = (0..edits.len()).max_by_key(|&i| scores[i]).unwrap_or(0);
        Answer::Edit(edits[best].into())
    };
    let mut host = Host::new(&t, parts, Budget(5), None, Mode::Exact, None, None)?;
    let out = budgeted(&task, &mut programmer, &mut host)?;
    if let Verdict::Repair {
        recovery: Some(recovery),
        edit,
        full,
    } = out.verdict
    {
        println!("recovery {recovery}, edit {edit}, full {full}");
    }
    println!("calls {}, left {}", out.calls, host.remaining());
    Ok(())
}
