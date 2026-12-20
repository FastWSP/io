use fastwsp::ground::num::Rational;
use fastwsp::ground::seed::Seed;
use fastwsp::measure::stat::Permutations;

fn main() -> Result<(), fastwsp::Error> {
    // eight plants in one bed: the first four had the new feed, the last four the old
    let growth = [21, 24, 26, 28, 16, 18, 20, 23];
    // the growth of whatever stands in the first four places
    let statistic =
        |order: &[usize]| Rational::integer(order[..4].iter().map(|&u| growth[u]).sum());
    let observed = statistic(&[0, 1, 2, 3, 4, 5, 6, 7]);
    let yn = |b: bool| if b { "yes" } else { "no" };

    // 8! - 1 = 40,319 arrangements besides the data's own: few enough to deal every one
    let every = Permutations::new(&[8], 50_000, Seed(20261220), "stat.example")?;
    let mut values = Vec::new();
    for k in 0..every.count() {
        values.push(statistic(&every.arrangement(k)?));
    }
    let p = every.p_value(&observed, &values)?;
    println!(
        "observed {observed}; {} arrangements, exhaustive: {}",
        every.count(),
        yn(every.exhaustive())
    );
    println!(
        "{} as large or larger: p = {}, exact: {}",
        p.extreme,
        p.p,
        yn(p.exact)
    );

    // 999 drawn from a seed instead, each dealt on its own: a little above the exact p, and never 0
    let drawn = Permutations::new(&[8], 999, Seed(20261220), "stat.example")?;
    let mut values = Vec::new();
    for k in 0..drawn.count() {
        values.push(statistic(&drawn.arrangement(k)?));
    }
    let p = drawn.p_value(&observed, &values)?;
    println!(
        "999 drawn: {} as large or larger, p = {}, exact: {}",
        p.extreme,
        p.p,
        yn(p.exact)
    );
    println!("arrangement 0 of the draw: {:?}", drawn.arrangement(0)?);
    Ok(())
}
