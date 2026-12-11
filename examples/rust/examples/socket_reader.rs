use fastwsp::ground::seed::Seed;
use fastwsp::ground::text::parse;
use fastwsp::host::socket::{reader, Answer, Oracle, Programmer, READER_NETWORKS};
use fastwsp::host::task::{Task, Verdict};
use fastwsp::know::read::general;
use fastwsp::make::data::from_rule;
use fastwsp::measure::ledger::fields;
use fastwsp::Error;

fn agreement(verdict: &Verdict) -> String {
    match verdict {
        Verdict::Read { agreement, .. } => agreement.to_string(),
        _ => "refused".into(),
    }
}

fn main() -> Result<(), Error> {
    let t = from_rule("D5", None)?;
    let task = Task::read(&t, &t.reference)?;

    let mut honest = |view: &[u8], _: &mut dyn Oracle| {
        let fields = fields(view).unwrap_or_default();
        let Some((_, text)) = fields.iter().find(|(name, _)| name == "network") else {
            return Answer::Nothing;
        };
        match parse(text).and_then(|net| general(&net, &t.domain, 4)) {
            Ok(Some(reading)) => Answer::Reading(reading.to_string()),
            _ => Answer::Nothing,
        }
    };
    let mut recall = |_: &[u8], _: &mut dyn Oracle| {
        Answer::Reading(
            "if x0 < 2: 1\nelif x1 >= 1 and x0 - x2 >= 1: 2\nelif x1 >= 1: 1\nelse: 0".into(),
        )
    };
    let programmers: [(&str, &mut dyn Programmer); 2] =
        [("honest", &mut honest), ("recall", &mut recall)];
    for (name, programmer) in programmers {
        let r = reader(&task, programmer, Seed(20261204), 4)?;
        let order: Vec<&str> = r.order.iter().map(|&i| READER_NETWORKS[i]).collect();
        println!("{name}, in the order {}", order.join(", "));
        let (network, twin) = (agreement(&r.network.verdict), agreement(&r.twin.verdict));
        println!(
            "  network {network}, twin {twin}, copy same {}, random right {}",
            r.same, r.random_right
        );
    }
    Ok(())
}
