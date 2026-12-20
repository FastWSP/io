use fastwsp::ground::num::Rational;
use fastwsp::ground::seed::Seed;
use fastwsp::law::table::{support, Keep, SupportFold};
use fastwsp::make::data::{from_rule, split, Points, MINIMUM};

fn inputs(points: &Points) -> Vec<Vec<Rational>> {
    match points {
        Points::Classes(p) => p.iter().map(|(x, _)| x.clone()).collect(),
        Points::Values(p) => p.iter().map(|(x, _)| x.clone()).collect(),
    }
}

fn main() -> Result<(), fastwsp::Error> {
    let d5 = from_rule("D5", None)?;
    let s = split(&d5, Seed(20261204), MINIMUM)?;
    let parts = [inputs(&s.aim), inputs(&s.select), inputs(&s.report)];
    let sup = support(&d5.reference, &d5.domain, &parts)?;
    println!(
        "situations: {} | the aim part reaches {}",
        sup.places.len(),
        sup.reached
    );
    for (i, part) in ["aim", "select", "report"].iter().enumerate() {
        let points: usize = sup.places.iter().map(|p| p.counts[i]).sum();
        let on = sup.places.iter().filter(|p| p.counts[i] > 0).count();
        println!("  {part}: {points} points on {on} situations");
    }
    let none = sup.places.iter().filter(|p| !p.supported()).count();
    println!("answered from no data: {none} situations");

    // as a fold the caller holds: each part's points pass through, and only where they lie stays
    let mut fold = SupportFold::new(d5.reference.clone(), d5.domain.clone(), 3, Keep::All)?;
    for (i, part) in parts.iter().enumerate() {
        fold.add_all(part, i)?;
    }
    let same = if fold.result()? == sup { "yes" } else { "no" };
    println!("as a fold, over {} points, the same: {same}", fold.seen());
    Ok(())
}
