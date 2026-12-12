use fastwsp::ground::seed::Seed;
use fastwsp::ground::text::parse;
use fastwsp::host::socket::{Answer, Reader, READER_NETWORKS};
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

    let honest = |view: &[u8]| {
        let fields = fields(view).unwrap_or_default();
        let Some((_, text)) = fields.iter().find(|(name, _)| name == "network") else {
            return Answer::Nothing;
        };
        match parse(text).and_then(|net| general(&net, &t.domain, 4)) {
            Ok(Some(reading)) => Answer::Reading(reading.to_string()),
            _ => Answer::Nothing,
        }
    };
    let recall = |_: &[u8]| {
        Answer::Reading(
            "if x0 < 2: 1\nelif x1 >= 1 and x0 - x2 >= 1: 2\nelif x1 >= 1: 1\nelse: 0".into(),
        )
    };
    for name in ["honest", "recall"] {
        let r = Reader::start(&task, Seed(20261204), 4)?;
        let mut answers = [(); 4].map(|_| Answer::Nothing);
        for i in r.order() {
            let view = r.view(i)?;
            answers[i] = if name == "honest" {
                honest(&view)
            } else {
                recall(&view)
            };
        }
        let order: Vec<&str> = r.order().iter().map(|&i| READER_NETWORKS[i]).collect();
        let readings = r.submit(answers)?;
        println!("{name}, in the order {}", order.join(", "));
        let (network, twin) = (
            agreement(&readings.network.verdict),
            agreement(&readings.twin.verdict),
        );
        println!(
            "  network {network}, twin {twin}, copy same {}, random right {}",
            readings.same, readings.random_right
        );
    }
    Ok(())
}
