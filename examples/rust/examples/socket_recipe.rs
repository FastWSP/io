use fastwsp::ground::net::Mode;
use fastwsp::ground::seed::Seed;
use fastwsp::ground::text::{render, Digits, Layout};
use fastwsp::host::socket::{Answer, Session, Setting};
use fastwsp::host::task::{Task, Verdict};
use fastwsp::make::build::Recipe;
use fastwsp::make::data::{from_rule, split, MINIMUM};
use fastwsp::measure::oracle::{Budget, Host};
use fastwsp::Error;

fn main() -> Result<(), Error> {
    let t = from_rule("D5", None)?;
    let parts = split(&t, Seed(20261204), MINIMUM)?;
    let host = || Host::new(&t, parts.clone(), Budget(0), None, Mode::Exact, None, None);
    let arch = "arch 3-6-3-3 relu relu linear";
    let task = Task::write(&t, (&t.features, &t.classes), arch, 57, 0)?;
    let rule = r"if x0 < 2: 1\nelif x1 >= 1 and x0 - x2 >= 1: 2\nelif x1 >= 1: 1\nelse: 0";
    let d5 = format!(r#"compile_rules("{rule}", 3, [[0, 7], [0, 7], [0, 7]])"#);
    let d5 = Recipe::parse(&d5)?;
    println!("{}, {} characters", d5.name(), d5.length());

    let out = Session::start(Setting::Recipe, &task, host()?)?.submit(Answer::Recipe(d5))?;
    let form = out.answer.form();
    if let Verdict::Write {
        right,
        used,
        within,
    } = out.verdict
    {
        println!("{form} -> right {right}, used {used}, within {within}");
    }
    let network = Answer::Network(render(&t.reference, Layout::Dense, Digits::Exact));
    let out = Session::start(Setting::Recipe, &task, host()?)?.submit(network)?;
    if let Verdict::Refused(reasons) = out.verdict {
        println!("{} -> refused: {}", out.answer.form(), reasons.join(", "));
    }
    Ok(())
}
