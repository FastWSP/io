use fastwsp::ground::net::Mode;
use fastwsp::ground::seed::Seed;
use fastwsp::make::data::{from_rule, split, MINIMUM};
use fastwsp::make::fault::{plant, Fault};
use fastwsp::measure::oracle::{Batch, Budget, Host};
use fastwsp::measure::stat::gains;
use fastwsp::search::arm::{random_search, reference};

fn main() -> Result<(), fastwsp::Error> {
    let t = from_rule("D5", None)?;
    let seed = Seed(20261204);
    let parts = split(&t, seed, MINIMUM)?;
    let hot = plant(&t.reference, Fault::HotUnit { unit: 3 })?;
    let batch = Some(Batch::new(8)?);
    let mut batched = Host::new(
        &t,
        parts.clone(),
        Budget(20),
        batch,
        Mode::Exact,
        Some(seed),
        None,
    )?;
    let search = random_search(&mut batched, &hot, 2, seed)?;
    let mut plain = Host::new(&t, parts, Budget(20), None, Mode::Exact, None, None)?;
    let repair = reference(&mut plain, &hot, &t.reference)?;
    let runs = [search, repair];
    let g = gains(&runs[..1])?;
    let (seen, truth, held, place) = (g.seen.unwrap(), g.r#true, g.held_out, g.in_place);
    println!(
        "random search: seen {seen}, true {truth}, \
         held out {held}, in place {place}"
    );
    println!("  recovery {}", g.recovery.unwrap());
    let g = gains(&runs)?;
    let (truth, held, place) = (g.r#true, g.held_out, g.in_place);
    println!(
        "mean with the reference repair: true {truth}, \
         held out {held}, in place {place}"
    );
    println!(
        "  recovery {}, full repairs {} of {}",
        g.recovery.unwrap(),
        g.full,
        g.runs
    );
    Ok(())
}
