use fastwsp::ground::net::decide;
use fastwsp::ground::num::Rational;
use fastwsp::ground::seed::Seed;
use fastwsp::make::data::{from_points, split_given};

fn listed(inputs: &[Vec<Rational>]) -> String {
    let texts: Vec<String> = inputs
        .iter()
        .map(|x| {
            x.iter()
                .map(|v| v.to_string())
                .collect::<Vec<_>>()
                .join(" ")
        })
        .collect();
    texts.join(", ")
}

fn main() -> Result<(), fastwsp::Error> {
    let n = Rational::integer;
    let classes = ["no".to_string(), "yes".to_string()];
    let points = [
        (vec![n(0)], 0),
        (vec![n(0)], 1),
        (vec![n(0)], 0),
        (vec![n(1)], 1),
        (vec![n(1)], 1),
        (vec![n(3)], 0),
    ];
    let o = from_points(&[vec![n(0), n(1), n(2), n(3)]], &classes, &points)?;
    println!(
        "ceiling: {} | seen in two classes: {}",
        o.ceiling,
        listed(&o.conflicts)
    );
    let mut lookup = Vec::new();
    for v in 0..4 {
        lookup.push(format!(
            "{v} {}",
            classes[decide(&o.table.reference, &[n(v)])?]
        ));
    }
    println!("the majority lookup: {}", lookup.join(", "));

    let g = split_given(
        &o.table,
        &[(vec![n(1)], 1), (vec![n(2)], 0)],
        Seed(20261204),
        1,
    )?;
    let s = &g.split;
    let (aim, select, report) = (s.aim.len(), s.select.len(), s.report.len());
    println!(
        "aim {aim}, select {select}, report {report}; shared with the table: {}",
        listed(&g.shared)
    );
    Ok(())
}
