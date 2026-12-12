use fastwsp::ground::num::Rational;
use fastwsp::ground::seed::Seed;
use fastwsp::host::protocol::{judge, plan, Judgement};
use fastwsp::host::socket::Answer;
use fastwsp::host::task::Task;
use fastwsp::make::data::{from_rule, split, MINIMUM};
use fastwsp::make::fault::{plant, Fault};
use fastwsp::measure::stat::SuccessRule;
use fastwsp::Error;

fn main() -> Result<(), Error> {
    let t = from_rule("D5", None)?;
    let hot = plant(&t.reference, Fault::HotUnit { unit: 3 })?;
    let task = Task::repair(&t, &hot, 2, &split(&t, Seed(20261204), MINIMUM)?)?;
    let rule = SuccessRule::new("P2", &[("budget", Rational::integer(2))])?;
    let answer = |arm: &str| match arm {
        "fix" => Answer::Edit("L1.W[3, :] *= 1/20\nL1.b[3] *= 1/20".into()),
        _ => Answer::Nothing,
    };

    let (digest, seed) = (rule.digest(), Seed(20261204));
    let p = plan(&task, &rule, &digest, &["fix", "blank"], 4, seed, 0)?;
    let mut sessions = Vec::new();
    for i in 0..p.calls().len() {
        sessions.push(p.start(i)?);
    }
    let mut outcomes = Vec::new();
    for (session, call) in sessions.into_iter().zip(p.calls()) {
        outcomes.push(session.submit(answer(&call.arm))?);
    }
    let record = judge(&p, &outcomes)?;
    println!("order {:?} calls {}", record.order, record.calls.len());
    for (name, judgement) in &record.judgements {
        let Judgement::Verdict(v) = judgement else {
            continue;
        };
        let f = v.figures.as_ref().unwrap();
        let (recovery, placebo, over_search) = (f[0], f[1], f[2]);
        println!(
            "{name} {}: recovery {recovery}, placebo {placebo}, over search {over_search}",
            v.tag
        );
        for (condition, reason) in &v.unmet {
            println!("  {condition}: {reason}");
        }
    }
    Ok(())
}
