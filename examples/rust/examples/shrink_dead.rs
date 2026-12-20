use fastwsp::ground::num::Rational;
use fastwsp::ground::text::{render, Digits, Layout};
use fastwsp::know::shrink::drop_dead;
use fastwsp::law::table::same_function;
use fastwsp::make::data::from_rule;

fn main() -> Result<(), fastwsp::Error> {
    let t = from_rule("D5", None)?;
    let n = Rational::integer;
    let low_fuel = drop_dead(&t.reference, &[(n(0), n(1)), (n(0), n(7)), (n(0), n(7))])?;
    println!(
        "widths {:?} -> {:?}",
        t.reference.widths(),
        low_fuel.widths()
    );
    println!("{}", render(&low_fuel, Layout::Dense, Digits::Exact));
    let values = |k: i128| (0..k).map(n).collect::<Vec<_>>();
    let low_box = vec![values(2), values(8), values(8)];
    for (label, domain) in [("fuel 0..1", &low_box), ("fuel 0..7", &t.domain)] {
        let same = same_function(&t.reference, &low_fuel, domain)?;
        println!(
            "{label}: {}",
            if same {
                "same outputs"
            } else {
                "other outputs"
            }
        );
    }
    Ok(())
}
