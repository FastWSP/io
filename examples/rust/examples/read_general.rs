use fastwsp::know::read::{general, grade, smallest, GENERAL_CAP};
use fastwsp::make::data::from_rule;
use fastwsp::make::fault::{plant, Fault};

fn main() -> Result<(), fastwsp::Error> {
    let t = from_rule("D5", None)?;
    let hot = plant(&t.reference, Fault::HotUnit { unit: 3 })?;
    let reading = general(&hot, &t.domain, GENERAL_CAP)?.expect("a reading within the cap");
    println!("hot unit 3, read:");
    println!("{reading}");
    let (agreement, size) = grade(&reading, &hot, &t.domain)?;
    println!("agreement {agreement}, size {size}");

    let s = smallest(&t.reference, &t.domain, 1, 4)?;
    let proved = if s.exact { "proved" } else { "not proved" };
    println!(
        "D5, smallest with weights in -1..1: size {}, {proved}",
        s.lower
    );
    if let Some(best) = s.best {
        println!("{best}");
    }
    Ok(())
}
