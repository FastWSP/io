use fastwsp::measure::stat::inter_coder;

fn run(parts: &[(usize, usize)]) -> Vec<usize> {
    parts
        .iter()
        .flat_map(|&(v, n)| std::iter::repeat_n(v, n))
        .collect()
}

fn main() -> Result<(), fastwsp::Error> {
    // Scott pools the two coders:
    // chance is the square of each category's share of all the labels
    // Artstein & Poesio (2008), Table 4, item for item
    let first = run(&[(0, 46), (1, 44), (2, 10)]);
    let second = run(&[(0, 46), (0, 6), (1, 32), (2, 6), (2, 10)]);
    let t = inter_coder(&first, &second, 3)?;
    println!(
        "observed {}; by chance, pooled: {}",
        t.observed, t.scott_expected
    );
    let (pi, kappa) = (&t.scott_pi, &t.cohen_kappa);
    println!(
        "pi = {pi}, about {:.4}; kappa = {kappa}, about {:.4}",
        pi.to_f64(),
        kappa.to_f64()
    );

    // where the coders lean differently, Cohen's chance falls and kappa climbs above pi
    let first = run(&[(0, 60), (1, 40)]);
    let second = run(&[(0, 30), (1, 30), (0, 10), (1, 30)]);
    let t = inter_coder(&first, &second, 2)?;
    println!(
        "one leans 60/40, the other 40/60: observed {}, pi {}, kappa {}",
        t.observed, t.scott_pi, t.cohen_kappa
    );
    Ok(())
}
