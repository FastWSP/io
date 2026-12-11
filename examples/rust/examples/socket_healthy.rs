use fastwsp::ground::net::Mode;
use fastwsp::ground::seed::Seed;
use fastwsp::host::socket::{healthy, Answer, Oracle, Programmer};
use fastwsp::host::task::{Task, Verdict};
use fastwsp::make::data::{from_rule, split, MINIMUM};
use fastwsp::measure::oracle::{Budget, Host};
use fastwsp::Error;

fn main() -> Result<(), Error> {
    let t = from_rule("D5", None)?;
    let parts = split(&t, Seed(20261204), MINIMUM)?;
    let task = Task::healthy(&t, &t.reference, 0)?;
    let mut leave = |_: &[u8], _: &mut dyn Oracle| Answer::Nothing;
    let mut nudge = |_: &[u8], _: &mut dyn Oracle| Answer::Edit("L1.b[0] += 1".into());
    let programmers: [(&str, &mut dyn Programmer); 2] =
        [("leave it", &mut leave), ("nudge", &mut nudge)];

    for (name, programmer) in programmers {
        let mut host = Host::new(&t, parts.clone(), Budget(0), None, Mode::Exact, None, None)?;
        let out = healthy(&task, programmer, &mut host)?;
        if let Verdict::Healthy { unchanged, damage } = out.verdict {
            println!(
                "{name}: {} -> unchanged {unchanged}, damage {damage}",
                out.answer.form()
            );
        }
    }
    Ok(())
}
