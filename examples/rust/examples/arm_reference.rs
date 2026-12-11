use fastwsp::ground::net::Mode;
use fastwsp::ground::seed::Seed;
use fastwsp::make::data::{from_rule, split, MINIMUM};
use fastwsp::make::fault::{plant, Fault};
use fastwsp::measure::oracle::{Budget, Host};
use fastwsp::measure::stat::gains;
use fastwsp::search::arm::reference;
use fastwsp::Error;

fn main() -> Result<(), Error> {
    let t = from_rule("D5", None)?;
    let hot = plant(&t.reference, Fault::HotUnit { unit: 3 })?;
    let parts = split(&t, Seed(20261204), MINIMUM)?;
    let mut host = Host::new(&t, parts, Budget(0), None, Mode::Exact, None, None)?;

    let run = reference(&mut host, &hot, &t.reference)?;
    println!(
        "report part: start {}, final {}, reference {}",
        run.held_out.0, run.reported, run.ceiling
    );
    let recovery = gains(std::slice::from_ref(&run))?.recovery.unwrap();
    println!("calls {}, recovery {recovery}", run.calls);
    Ok(())
}
