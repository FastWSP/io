use fastwsp::ground::gate::Candidate;
use fastwsp::ground::net::Mode;
use fastwsp::ground::seed::Seed;
use fastwsp::make::data::{from_rule, split, MINIMUM};
use fastwsp::make::fault::{plant, Fault};
use fastwsp::measure::oracle::{Budget, Host};

fn main() -> Result<(), fastwsp::Error> {
    let t = from_rule("D5", None)?;
    let hot = plant(&t.reference, Fault::HotUnit { unit: 3 })?;
    for budget in [Budget(2), Budget(0)] {
        println!("budget {}:", budget.0);
        let parts = split(&t, Seed(20261204), MINIMUM)?;
        let mut host = Host::new(&t, parts, budget, None, Mode::Exact, None, None)?;
        let mut aim = host.aim();
        for net in [&t.reference, &hot, &t.reference] {
            match aim.evaluate(&Candidate::from(net)) {
                Ok((score, _)) => {
                    let score = score.unwrap();
                    println!(
                        "  score {score}, calls {}, remaining {}",
                        aim.calls(),
                        aim.remaining()
                    );
                }
                Err(e) => {
                    println!("  {} {e}", e.name());
                    break;
                }
            }
        }
    }
    Ok(())
}
