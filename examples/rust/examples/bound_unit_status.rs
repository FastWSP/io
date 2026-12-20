use fastwsp::ground::num::Rational;
use fastwsp::know::bound::unit_status;
use fastwsp::make::data::from_rule;

fn main() -> Result<(), fastwsp::Error> {
    let t = from_rule("D5", None)?;
    let n = Rational::integer;
    let low_fuel = [(n(0), n(1)), (n(0), n(7)), (n(0), n(7))];
    for (label, cube) in [("fuel 0..7", [(n(0), n(7)); 3]), ("fuel 0..1", low_fuel)] {
        println!("{label}, load 0..7, dist 0..7");
        for (name, units) in t
            .reference
            .names()
            .iter()
            .zip(unit_status(&t.reference, &cube)?)
        {
            match units {
                Some(units) => {
                    let names: Vec<&str> = units.iter().map(|s| s.name()).collect();
                    println!("  {name}: {}", names.join(" "));
                }
                None => println!("  {name}: not relu"),
            }
        }
    }
    Ok(())
}
