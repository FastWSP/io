use fastwsp::ground::net::Mode;
use fastwsp::ground::seed::Seed;
use fastwsp::ground::text::{render, Digits, Layout};
use fastwsp::host::socket::{recipe, Answer, Oracle};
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

    let mut cook = |_: &[u8], _: &mut dyn Oracle| Answer::Recipe(d5.clone());
    let out = recipe(&task, &mut cook, &mut host()?)?;
    let form = out.answer.form();
    if let Verdict::Write {
        right,
        used,
        within,
    } = out.verdict
    {
        println!("{form} -> right {right}, used {used}, within {within}");
    }
    let network = render(&t.reference, Layout::Dense, Digits::Exact);
    let mut write = |_: &[u8], _: &mut dyn Oracle| Answer::Network(network.clone());
    let out = recipe(&task, &mut write, &mut host()?)?;
    if let Verdict::Refused(reasons) = out.verdict {
        println!("{} -> refused: {}", out.answer.form(), reasons.join(", "));
    }
    Ok(())
}
