use fastwsp::ground::seed::Seed;
use fastwsp::make::data::{from_rule, split, Points, MINIMUM};

fn main() -> Result<(), fastwsp::Error> {
    let d5 = from_rule("D5", None)?;
    let s = split(&d5, Seed(20261204), MINIMUM)?;
    println!("D5 split: {}", s.split);
    for (part, points) in [
        ("aim", &s.aim),
        ("select", &s.select),
        ("report", &s.report),
    ] {
        let Points::Classes(points) = points else {
            continue;
        };
        let count = |i| points.iter().filter(|(_, y)| *y == i).count();
        let counts: Vec<String> = d5
            .classes
            .iter()
            .enumerate()
            .map(|(i, c)| format!("{c} {}", count(i)))
            .collect();
        println!("  {part} {}: {}", points.len(), counts.join(", "));
    }

    let s = split(&from_rule("D3", None)?, Seed(20261204), MINIMUM)?;
    let (aim, select, report) = (s.aim.len(), s.select.len(), s.report.len());
    println!(
        "D3 split: {} (aim {aim}, select {select}, report {report})",
        s.split
    );
    Ok(())
}
