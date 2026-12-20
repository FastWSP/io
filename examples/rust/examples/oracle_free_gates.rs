use fastwsp::ground::edit::apply;
use fastwsp::ground::gate::Candidate;
use fastwsp::ground::net::Mode;
use fastwsp::ground::num::Rational;
use fastwsp::ground::seed::Seed;
use fastwsp::make::data::{from_rule, split, MINIMUM};
use fastwsp::make::grow::add_silent_unit;
use fastwsp::measure::oracle::{Budget, Host};

fn main() -> Result<(), fastwsp::Error> {
    let t = from_rule("D5", None)?;
    let parts = split(&t, Seed(20261204), MINIMUM)?;
    let mut host = Host::new(&t, parts, Budget(1), None, Mode::Exact, None, None)?;
    let incoming = [1, -2, 3, 0, -1, 2].map(Rational::integer);
    let bigger = add_silent_unit(&t.reference, "L2", &incoming, &Rational::integer(-3))?;
    for (label, candidate) in [
        ("not a network", Candidate::read("not a network")),
        (
            "a weight of 10^7",
            Candidate::from(&apply(&t.reference, "L1.W[0, 0] = 10000000")?),
        ),
        ("one unit more", Candidate::from(&bigger)),
        ("the reference", Candidate::from(&t.reference)),
        ("one unit more, budget spent", Candidate::from(&bigger)),
    ] {
        let (score, failed) = host.aim().evaluate(&candidate)?;
        let result = match score {
            Some(score) => format!("score {score}"),
            None => format!(
                "fails {}",
                failed
                    .iter()
                    .map(|g| g.name())
                    .collect::<Vec<_>>()
                    .join(", ")
            ),
        };
        println!("{label}: {result}, calls {}", host.calls());
    }
    Ok(())
}
