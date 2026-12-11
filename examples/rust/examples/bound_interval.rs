use fastwsp::ground::num::Rational;
use fastwsp::know::bound::interval;
use fastwsp::make::data::from_rule;

fn main() -> Result<(), fastwsp::Error> {
    let t = from_rule("D5", None)?;
    let n = Rational::integer;
    let cube = [(n(0), n(7)); 3];
    for (name, (lo, hi)) in t.classes.iter().zip(interval(&t.reference, &cube)?) {
        println!("{name} in [{lo}, {hi}]");
    }

    let point = [(n(1), n(1)), (n(7), n(7)), (n(0), n(0))];
    let ranges: Vec<String> = interval(&t.reference, &point)?
        .iter()
        .map(|(lo, hi)| format!("[{lo}, {hi}]"))
        .collect();
    println!("fuel 1, load 7, dist 0: {}", ranges.join(" "));
    Ok(())
}
