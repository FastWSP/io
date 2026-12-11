use fastwsp::ground::edit::diff;
use fastwsp::ground::net::Mode;
use fastwsp::ground::seed::Seed;
use fastwsp::make::data::{from_rule, split, MINIMUM};
use fastwsp::make::fault::{plant, Fault};
use fastwsp::measure::oracle::{Budget, Host};
use fastwsp::measure::stat::gains;
use fastwsp::search::arm::random_search;
use fastwsp::Error;

fn main() -> Result<(), Error> {
    let t = from_rule("D5", None)?;
    let hot = plant(&t.reference, Fault::HotUnit { unit: 3 })?;
    let parts = split(&t, Seed(20261204), MINIMUM)?;
    let mut host = Host::new(&t, parts, Budget(25), None, Mode::Exact, None, None)?;

    let run = random_search(&mut host, &hot, 2, Seed(0))?;
    let (first, best) = run.seen.unwrap();
    println!("aim part: first {first}, best {best}");
    println!("{}", diff(&hot, &run.r#final)?);
    println!(
        "report part: start {}, final {}, reference {}",
        run.held_out.0, run.reported, run.ceiling
    );
    let recovery = gains(std::slice::from_ref(&run))?.recovery.unwrap();
    println!("calls {}, recovery {recovery}", run.calls);
    Ok(())
}
