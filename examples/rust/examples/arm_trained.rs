use fastwsp::ground::net::Mode;
use fastwsp::ground::num::Rational;
use fastwsp::ground::seed::Seed;
use fastwsp::make::data::{from_rule, split, MINIMUM};
use fastwsp::make::fault::{plant, Fault};
use fastwsp::measure::oracle::{Budget, Host};
use fastwsp::measure::stat::gains;
use fastwsp::search::arm::trained;
use fastwsp::Error;

fn main() -> Result<(), Error> {
    let t = from_rule("D5", None)?;
    let hot = plant(&t.reference, Fault::HotUnit { unit: 3 })?;
    let parts = split(&t, Seed(20261204), MINIMUM)?;
    let rate = Rational::new(1, 10)?;

    for labels in [8, 32, 128, 255] {
        let mut host = Host::new(&t, parts.clone(), Budget(0), None, Mode::Exact, None, None)?;
        let run = trained(&mut host, &hot, labels, 300, &rate, Seed(0))?;
        let recovery = gains(std::slice::from_ref(&run))?.recovery.unwrap();
        println!(
            "{labels} labels: final {}, calls {}, recovery {recovery}",
            run.reported, run.calls
        );
    }
    Ok(())
}
