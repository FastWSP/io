use fastwsp::ground::net::Mode;
use fastwsp::ground::seed::Seed;
use fastwsp::host::socket::{Answer, Session, Setting};
use fastwsp::host::task::{Task, Verdict};
use fastwsp::make::data::{from_rule, split, MINIMUM};
use fastwsp::measure::oracle::{Budget, Host};
use fastwsp::Error;

fn main() -> Result<(), Error> {
    let t = from_rule("D5", None)?;
    let parts = split(&t, Seed(20261204), MINIMUM)?;
    let task = Task::healthy(&t, &t.reference, 0)?;
    let answers = [
        ("leave it", Answer::Nothing),
        ("nudge", Answer::Edit("L1.b[0] += 1".into())),
    ];

    for (name, answer) in answers {
        let host = Host::new(&t, parts.clone(), Budget(0), None, Mode::Exact, None, None)?;
        let out = Session::start(Setting::Healthy, &task, host)?.submit(answer)?;
        if let Verdict::Healthy { unchanged, damage } = out.verdict {
            println!(
                "{name}: {} -> unchanged {unchanged}, damage {damage}",
                out.answer.form()
            );
        }
    }
    Ok(())
}
