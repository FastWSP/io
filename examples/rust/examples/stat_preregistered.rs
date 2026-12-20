use fastwsp::ground::num::Rational;
use fastwsp::measure::stat::{judge, Evidence, SuccessRule};

fn main() -> Result<(), fastwsp::Error> {
    let rule = SuccessRule::new("P1", &[("size-limit", Rational::integer(57))])?;
    let recorded = rule.digest();
    print!("{}", rule.text());
    println!("recorded {recorded}");
    for (label, evidence) in [
        (
            "right everywhere, 57 weights",
            Evidence::Write {
                agreement: Rational::ONE,
                params: 57,
            },
        ),
        (
            "63/64 right, 60 weights",
            Evidence::Write {
                agreement: Rational::new(63, 64)?,
                params: 60,
            },
        ),
    ] {
        let verdict = judge(&rule, &evidence, &recorded)?;
        let reasons: String = verdict
            .unmet
            .iter()
            .map(|(_, reason)| format!("; {reason}"))
            .collect();
        println!("{label}: {}{reasons}", verdict.tag);
    }
    let moved = SuccessRule::new("P1", &[("size-limit", Rational::integer(60))])?;
    if let Err(e) = judge(
        &moved,
        &Evidence::Write {
            agreement: Rational::ONE,
            params: 60,
        },
        &recorded,
    ) {
        println!("the limit moved after the run: {} {e}", e.name());
    }
    Ok(())
}
