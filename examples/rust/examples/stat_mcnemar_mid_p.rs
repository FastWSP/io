use fastwsp::measure::stat::mcnemar;

fn main() -> Result<(), fastwsp::Error> {
    // Fagerland, Lydersen & Laake (2013): the mid-p is the exact p less the chance of the count seen
    for (study, wins, losses) in [("Bentur et al.", 1, 7), ("Cavo et al.", 6, 16)] {
        let t = mcnemar(wins, losses)?;
        let (p, mid) = (t.exact().expect("it fits 128 bits"), t.mid_exact().expect("it fits 128 bits"));
        println!(
            "{study}: {wins} against {losses}, exact p {p} ({:.4}), mid-p {mid} ({:.4})",
            p.to_f64(),
            mid.to_f64()
        );
    }
    // at the 5% level the two part: the exact test is the more cautious
    let cavo = mcnemar(6, 16)?;
    println!(
        "6 against 16 at 0.05: the exact p is {}, the mid-p {}",
        if cavo.bounds().lo() > 0.05 { "above" } else { "below" },
        if cavo.mid_bounds().hi() < 0.05 { "below" } else { "above" }
    );
    // equal counts: 1 less half the chance of the count seen, so 1/2 with no discordant item
    let mid = |wins, losses| Ok::<_, fastwsp::Error>(mcnemar(wins, losses)?.mid_exact().expect("it fits 128 bits"));
    println!("none against none: mid-p {}; 1 against 1: mid-p {}", mid(0, 0)?, mid(1, 1)?);
    // at 127 discordant items no mid-p fits 128 bits; its interval holds it
    let odd = mcnemar(63, 64)?;
    let fraction = odd.mid_exact().map_or("past 128 bits".to_string(), |x| x.to_string());
    println!(
        "63 against 64: p {}, mid-p {fraction}, in {}",
        odd.exact().expect("it is 1"),
        odd.mid_bounds()
    );
    Ok(())
}
