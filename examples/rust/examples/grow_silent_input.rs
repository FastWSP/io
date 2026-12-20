use fastwsp::ground::net::decide;
use fastwsp::ground::num::Rational;
use fastwsp::make::data::{from_rule, Points};
use fastwsp::make::grow::add_silent_input;

fn joined(widths: &[usize]) -> String {
    let texts: Vec<String> = widths.iter().map(|w| w.to_string()).collect();
    texts.join("-")
}

fn main() -> Result<(), fastwsp::Error> {
    let d5 = from_rule("D5", None)?;
    let grown = add_silent_input(&d5.reference)?;
    println!(
        "widths {} -> {}",
        joined(&d5.reference.widths()),
        joined(&grown.widths())
    );
    println!(
        "weights: {} -> {}",
        d5.reference.weights().len(),
        grown.weights().len()
    );
    let Points::Classes(points) = &d5.points else {
        unreachable!("D5 has classes")
    };
    for extra in [0, 5, -3] {
        let mut same = 0;
        for (x, _) in points {
            let mut wider = x.clone();
            wider.push(Rational::integer(extra));
            if decide(&grown, &wider)? == decide(&d5.reference, x)? {
                same += 1;
            }
        }
        println!(
            "the new input at {extra}: {same} of {} decisions the same",
            points.len()
        );
    }
    Ok(())
}
