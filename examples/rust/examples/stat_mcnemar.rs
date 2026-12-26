use fastwsp::measure::stat::mcnemar;

fn main() -> Result<(), fastwsp::Error> {
    // Fagerland, Lydersen & Laake (2013), their two worked tables:
    // only the pairs that disagree count
    for (study, wins, losses) in [("Bentur et al.", 1, 7), ("Cavo et al.", 6, 16)] {
        let p = mcnemar(wins, losses)?.exact().expect("it fits 128 bits");
        println!(
            "{study}: {wins} against {losses}, exact p = {p}, about {:.4}",
            p.to_f64()
        );
    }
    // which of the two is called the first changes nothing,
    // and equal counts show no difference at all
    let p = |wins, losses| -> Result<_, fastwsp::Error> {
        Ok(mcnemar(wins, losses)?.exact().expect("it fits 128 bits"))
    };
    println!(
        "7 against 1: p = {}; 12 against 12: p = {}; none against none: p = {}",
        p(7, 1)?,
        p(12, 12)?,
        p(0, 0)?
    );
    // past 127 discordant items the fraction passes 128 bits; the interval always holds the p
    let large = mcnemar(400, 600)?;
    let exact = match large.exact() {
        Some(x) => x.to_string(),
        None => "no fraction of 128 bits".to_string(),
    };
    println!("400 against 600: {exact}, and p lies in {}", large.bounds());
    if let Err(e) = mcnemar((1 << 28) + 1, 1 << 29) {
        println!("a smaller count past the walk's steps: {} {e}", e.name());
    }
    Ok(())
}
