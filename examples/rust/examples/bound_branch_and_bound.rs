use fastwsp::ground::num::Rational;
use fastwsp::know::bound::{complete, query, verify, Answer, Certificate};
use fastwsp::make::data::from_rule;

fn show(x: &[Rational]) -> String {
    format!(
        "[{}]",
        x.iter()
            .map(|v| v.to_string())
            .collect::<Vec<_>>()
            .join(", ")
    )
}

fn main() -> Result<(), fastwsp::Error> {
    let t = from_rule("D5", None)?;
    let n = Rational::integer;
    let cube = [(n(0), n(7)); 3];
    let refuel = (vec![n(0), n(1), n(0)], n(0));
    let cert = complete(&t.reference, &cube, &refuel, 4096)?;
    println!("max refuel: {} at {}", cert.bound, show(&cert.x));
    let (leaves, branches, fixed) = cert.size();
    println!("tree: {leaves} leaves, {branches} branches, {fixed} fixed");
    println!(
        "verify: {} reasons",
        verify(&t.reference, &cube, &refuel, &cert)?.len()
    );
    let reasons = verify(
        &t.reference,
        &cube,
        &refuel,
        &Certificate {
            bound: n(9),
            ..cert
        },
    )?;
    println!(
        "forged bound 9: {} reasons, the first: {}",
        reasons.len(),
        reasons[0]
    );
    for c in [9, 10] {
        match query(&t.reference, &cube, &refuel, &n(c), 4096)? {
            Answer::Proven(max) => println!("refuel <= {c}: proven {max}"),
            Answer::Counterexample(x) => println!("refuel <= {c}: counterexample {}", show(&x)),
        }
    }
    Ok(())
}
