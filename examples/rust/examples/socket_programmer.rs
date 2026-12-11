use fastwsp::ground::net::Mode;
use fastwsp::ground::seed::Seed;
use fastwsp::host::socket::{once, Answer, Oracle, Programmer};
use fastwsp::host::task::{Task, Verdict};
use fastwsp::make::data::{from_rule, split, MINIMUM};
use fastwsp::make::fault::{plant, Fault};
use fastwsp::measure::oracle::{Budget, Host};
use fastwsp::Error;

struct Fixed(&'static str);

impl Programmer for Fixed {
    fn answer(&mut self, view: &[u8], oracle: &mut dyn Oracle) -> Answer {
        let (bytes, left) = (view.len(), oracle.remaining());
        println!("shown {bytes} bytes, {left} calls left");
        Answer::Edit(self.0.into())
    }
}

fn main() -> Result<(), Error> {
    let t = from_rule("D5", None)?;
    let parts = split(&t, Seed(20261204), MINIMUM)?;
    let faulty = plant(&t.reference, Fault::OutputBias { row: 0 })?;
    let task = Task::repair(&t, &faulty, 0, &parts)?;

    let mut object = Fixed("L3.b[0] = 1");
    let mut closure = |_: &[u8], _: &mut dyn Oracle| Answer::Edit("L3.b[0] = 2".into());
    let programmers: [(&str, &mut dyn Programmer); 2] =
        [("an object", &mut object), ("a closure", &mut closure)];
    for (name, programmer) in programmers {
        let mut host = Host::new(&t, parts.clone(), Budget(0), None, Mode::Exact, None, None)?;
        let out = once(&task, programmer, &mut host)?;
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
