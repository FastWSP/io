use fastwsp::ground::num::Rational;
use fastwsp::ground::seed::Seed;
use fastwsp::make::data::{from_points, from_rule, split, Observed, Split, Table, MINIMUM};

fn main() -> Result<(), fastwsp::Error> {
    let word = |same: bool| if same { "yes" } else { "no" };
    let d5 = from_rule("D5", None)?;
    let b = d5.bytes();
    let text = String::from_utf8_lossy(&b).to_string();
    let head: Vec<&str> = text.split('\n').take(8).collect();
    println!("{}", head.join("\n"));
    println!("D5: {} bytes, sha256 {}", b.len(), d5.digest());
    println!(
        "read back, the same bytes: {}",
        word(Table::read(&b)?.bytes() == b)
    );

    let s = split(&d5, Seed(20261204), MINIMUM)?;
    let same = Split::read(&s.bytes())?.bytes() == s.bytes();
    println!(
        "its split: {} bytes, read back the same: {}",
        s.bytes().len(),
        word(same)
    );

    let n = Rational::integer;
    let points = [
        (vec![n(0)], 0),
        (vec![n(0)], 1),
        (vec![n(0)], 0),
        (vec![n(1)], 1),
        (vec![n(1)], 1),
        (vec![n(3)], 0),
    ];
    let o = from_points(
        &[vec![n(0), n(1), n(2), n(3)]],
        &["no".into(), "yes".into()],
        &points,
    )?;
    let r = Observed::read(&o.bytes(Some(&["hour".to_string()]))?)?;
    let (before, after) = (o.table.features.join(", "), r.table.features.join(", "));
    println!(
        "an observed table, named on the way out: {before} -> {after}, ceiling {}",
        r.ceiling
    );

    if let Err(e) = Table::read(
        text.replace("answers 5\nclass", "answers 5\nvalue")
            .as_bytes(),
    ) {
        println!("answers value for class: {} {e}", e.name());
    }
    Ok(())
}
