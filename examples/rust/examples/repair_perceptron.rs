use fastwsp::ground::net::decide;
use fastwsp::ground::num::Rational;
use fastwsp::ground::text::{parse, render, Digits, Layout};
use fastwsp::search::repair::{averaged_perceptron, perceptron};

fn counts(d: &[usize]) -> Vec<Rational> {
    (0..6)
        .map(|t| Rational::integer(d.iter().filter(|&&x| x == t).count() as i128))
        .collect()
}

fn main() -> Result<(), fastwsp::Error> {
    let sport: [&[usize]; 4] = [&[0, 1, 2], &[0, 0, 2], &[1, 2, 2], &[0, 1]];
    let food: [&[usize]; 4] = [&[3, 4], &[3, 5, 5], &[4, 5, 3], &[5, 4]];
    let mut points: Vec<(Vec<Rational>, usize)> = Vec::new();
    points.extend(sport.iter().map(|d| (counts(d), 0)));
    points.extend(food.iter().map(|d| (counts(d), 1)));
    let name = ["sport", "food"];

    // Collins (2002): one row and one bias a class;
    // a mistake adds the point to its class's row and takes it from the chosen
    let zeros = parse("arch 6-2 linear")?;
    let run = perceptron(&zeros, &points, 10)?;
    for m in &run.mistakes {
        let (class, chosen) = (name[points[m.point].1], name[m.chosen]);
        println!(
            "pass {}: point {} ({class}) was taken for {chosen}",
            m.pass, m.point
        );
    }
    let converged = if run.converged { "yes" } else { "no" };
    println!(
        "converged: {converged}, after {} passes; {} weights changed from zeros",
        run.passes,
        run.edit.len()
    );
    println!("{}", render(&run.network, Layout::Dense, Digits::Exact));

    // the averaged perceptron: each weight the exact mean of its values
    // after every point of every pass
    let avg = averaged_perceptron(&zeros, &points, 10)?;
    println!("{}", render(&avg.network, Layout::Dense, Digits::Exact));
    let fresh = counts(&[1, 4, 5]); // match, oven, sugar
    let (a, b) = (decide(&run.network, &fresh)?, decide(&avg.network, &fresh)?);
    println!("'match oven sugar': {} and {}", name[a], name[b]);
    Ok(())
}
