use fastwsp::ground::net::{decide, decide_or_abstain, decide_or_abstain_among, forward, Mode};
use fastwsp::ground::num::Rational;
use fastwsp::ground::text::parse;
use fastwsp::make::data::from_rule;

fn words(v: &[Rational]) -> String {
    let texts: Vec<String> = v.iter().map(|r| r.to_string()).collect();
    texts.join(" ")
}

fn main() -> Result<(), fastwsp::Error> {
    let d5 = from_rule("D5", None)?;
    for x in [[3, 1, 1], [1, 1, 1], [3, 0, 1]].map(|x| x.map(Rational::integer)) {
        let y = forward(&d5.reference, &x)?;
        let mut said = Vec::new();
        for margin in [0, 2].map(Rational::integer) {
            let c = decide_or_abstain(&d5.reference, &x, &margin, Mode::Exact)?;
            said.push(c.map_or("abstains".to_string(), |c| d5.classes[c].clone()));
        }
        println!(
            "{} -> {} | margin 0: {} | margin 2: {}",
            words(&x),
            words(&y),
            said[0],
            said[1]
        );
    }

    // where delivering is not allowed: the decision among the outputs that are
    let x = [3, 1, 1].map(Rational::integer);
    for legal in [&[0, 1][..], &[0], &[]] {
        let mut said = Vec::new();
        for margin in [0, 2].map(Rational::integer) {
            let c = decide_or_abstain_among(&d5.reference, &x, legal, &margin, Mode::Exact)?;
            said.push(c.map_or("abstains".to_string(), |c| d5.classes[c].clone()));
        }
        let names: Vec<&str> = legal.iter().map(|&i| d5.classes[i].as_str()).collect();
        let among = if names.is_empty() {
            "none".to_string()
        } else {
            names.join(" ")
        };
        println!(
            "among {among} at {} | margin 0: {} | margin 2: {}",
            words(&x),
            said[0],
            said[1]
        );
    }

    let tie = parse("arch 1-2 linear\nL1.W[:, :] = [1, 1]")?;
    let x = [Rational::integer(3)];
    let c = decide_or_abstain(&tie, &x, &Rational::integer(0), Mode::Exact)?;
    let said = c.map_or("abstains".to_string(), |c| c.to_string());
    println!(
        "{} -> decide says {} | margin 0: {said}",
        words(&forward(&tie, &x)?),
        decide(&tie, &x)?
    );

    if let Err(e) = decide_or_abstain(&tie, &x, &Rational::integer(-1), Mode::Exact) {
        println!("{} {e}", e.name());
    }
    if let Err(e) = decide_or_abstain_among(&tie, &x, &[1, 1], &Rational::integer(0), Mode::Exact) {
        println!("{} {e}", e.name());
    }
    Ok(())
}
