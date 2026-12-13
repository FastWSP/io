use fastwsp::ground::net::decide;
use fastwsp::ground::num::Rational;
use fastwsp::law::table::{Keep, Role};
use fastwsp::make::data::{from_points, ObservedFold};

fn main() -> Result<(), fastwsp::Error> {
    let n = Rational::integer;
    let classes = ["no".to_string(), "yes".to_string()];
    let domain = [vec![n(0), n(1), n(2), n(3)]];
    let points = [0, 0, 0, 1, 1, 3].map(|v| vec![n(v)]);
    let points: Vec<_> = points.into_iter().zip([0, 1, 0, 1, 1, 0]).collect();

    // teaching by counting: the points pass through, and only their counts stay
    let mut fold = ObservedFold::new(&domain, &classes, Keep::All)?;
    fold.add_all(&points[..4], Role::Aim)?;
    for (x, y) in &points[4..] {
        fold.add(x, *y, Role::Select)?;
    }
    // then compiling: the majority lookup of the counts, as a network, whenever it is read
    let lookup = fold.result()?;
    let listed = |x: &Vec<Rational>| {
        x.iter()
            .map(|v| v.to_string())
            .collect::<Vec<_>>()
            .join(" ")
    };
    let conflicts: Vec<String> = lookup.conflicts.iter().map(listed).collect();
    let (seen, ceiling) = (fold.seen(), &lookup.ceiling);
    println!(
        "{seen} points counted, ceiling {ceiling}, seen in two classes: {}",
        conflicts.join(", ")
    );
    let mut answers = Vec::new();
    for v in 0..4 {
        answers.push(format!(
            "{v} {}",
            classes[decide(&lookup.reference, &[n(v)])?]
        ));
    }
    println!("the majority lookup: {}", answers.join(", "));
    let compiled = from_points(&domain, &classes, &points)?.table.reference;
    let same = if lookup.reference == compiled {
        "yes"
    } else {
        "no"
    };
    println!("the network from_points compiles from the list: {same}");

    // counted in two places, merged, written and read back: the same counts as one fold
    let mut here = ObservedFold::new(&domain, &classes, Keep::All)?;
    let mut there = here.clone();
    here.add_all(&points[..4], Role::Aim)?;
    there.add_all(&points[4..], Role::Select)?;
    here.merge(&there)?;
    let back = ObservedFold::read(&here.bytes())?.bytes() == fold.bytes();
    let back = if back { "yes" } else { "no" };
    println!(
        "merged, {} bytes, read back as one fold: {back}",
        here.bytes().len()
    );

    if let Err(e) = fold.add(&[n(2)], 0, Role::Report) {
        println!("a point of the report part: {} {e}", e.name());
    }
    Ok(())
}
