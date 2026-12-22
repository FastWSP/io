use fastwsp::measure::stat::{choose, information_gain};

fn main() -> Result<(), fastwsp::Error> {
    // Quinlan (1986), Table 1: 14 Saturday mornings, 9 of class P and 5 of class N; each value's row its (P, N) counts
    let table: [(&str, Vec<Vec<u64>>); 5] = [
        ("outlook", vec![vec![2, 3], vec![4, 0], vec![3, 2]]),
        ("temperature", vec![vec![2, 2], vec![4, 2], vec![3, 1]]),
        ("humidity", vec![vec![3, 4], vec![6, 1]]),
        ("windy", vec![vec![6, 2], vec![3, 3]]),
        ("outlook, its values in another order", vec![vec![4, 0], vec![3, 2], vec![2, 3]]),
    ];
    let mut gains = Vec::new();
    for (_, rows) in &table {
        gains.push(information_gain(rows)?);
    }
    println!("the class before any question: {} bits", gains[0].prior());
    for ((name, _), g) in table.iter().zip(&gains) {
        println!("{name}: gain {} bits", g.gain()); // an interval that holds the true gain
    }
    let choice = choose(&gains)?.expect("a gain above 0"); // compared exactly, so a tie is found, and given whole
    let best: Vec<&str> = choice.best().iter().map(|&i| table[i].0).collect();
    println!("the largest gain: {}", best.join(", and "));
    Ok(())
}
