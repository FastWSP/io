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

    let programmers = [
        ("one programmer", "L3.b[0] = 1"),
        ("another", "L3.b[0] = 2"),
    ];
    for (name, text) in programmers {
        let host = Host::new(&t, parts.clone(), Budget(0), None, Mode::Exact, None, None)?;
        let session = Session::start(Setting::Once, &task, host)?;
        let (bytes, setting) = (session.view().len(), session.setting().name());
        let left = session.remaining();
        println!("shown {bytes} bytes in the setting {setting}, {left} calls left");
        let answer = Answer::text(session.kind(), text);
        let out = session.submit(answer)?;
        let Verdict::Repair { recovery, full, .. } = out.verdict else {
            continue;
        };
        let (form, recovery, view) = (out.answer.form(), recovery.unwrap(), &out.view[..12]);
        println!(
            "{name}: {form} -> recovery {recovery}, full {full}, calls {}, view {view}",
            out.calls
        );
    }
    Ok(())
}
