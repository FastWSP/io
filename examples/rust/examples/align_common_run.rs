use fastwsp::ground::align::{common_runs, SharedRuns};

// what a refusal says, or that the thing was accepted
fn refusal<T>(run: Result<T, fastwsp::Error>) -> String {
    match run {
        Ok(_) => "holds".to_string(),
        Err(e) => format!("{}: {e}", e.name()),
    }
}

fn main() -> Result<(), fastwsp::Error> {
    // two bus routes: the stops are the tokens, each compared whole
    let twelve = [
        "the station",
        "the market",
        "the church",
        "the school",
        "the park",
        "the mill",
        "the bridge",
        "the inn",
    ];
    let seven = [
        "the hospital",
        "the market",
        "the church",
        "the school",
        "the library",
        "the inn",
        "the park",
        "the mill",
        "the bridge",
        "the quay",
    ];
    // the caller states the table it allows: a cell for each pair of positions, ends included
    let cells = ((twelve.len() + 1) * (seven.len() + 1)) as u64;
    let (m, n) = (twelve.len() as u64, seven.len() as u64);

    // every stretch of two stops or more that both routes run, as long as it goes;
    // a place on a route counts from 0, as the runs and the reasons count it
    let runs = common_runs(&twelve, &seven, 2, cells)?;
    let (count, longest) = (runs.count(), runs.longest());
    println!("the 12 and the 7: {count} stretches together, the longest {longest} stops");
    for &(i, j, l) in runs.runs() {
        let stops = twelve[i as usize..(i + l) as usize].join(", ");
        println!("  at {i} on the 12 and {j} on the 7: {stops}");
    }
    let bytes = runs.bytes();
    println!("  {} bytes, digest {}", bytes.len(), &runs.digest()[..16]);

    // one stop is a stretch too: the inn, which the two routes reach at different places
    let ones = common_runs(&twelve, &seven, 1, cells)?;
    let lone: Vec<&str> = ones
        .runs()
        .iter()
        .filter(|r| r.2 == 1)
        .map(|r| twelve[r.0 as usize])
        .collect();
    let (count, alone) = (ones.count(), lone.join(", "));
    println!("at one stop or more: {count} stretches; alone: {alone}");
    // each stretch of l stops holds l - 1 places where both have the same two stops in a row
    let pairs = runs.window_pairs(2)?;
    println!("places where both have the same two stops in a row: {pairs}");

    // the checker reads the two routes and proves each stretch listed, and nothing more
    let check = |runs: &SharedRuns| refusal(runs.check(&twelve, &seven));
    println!("  the stretches checked: {}", check(&runs));
    let longer = SharedRuns::new(2, m, n, &[(1, 1, 4), (4, 6, 3)])?;
    println!("  the first a stop longer: {}", check(&longer));
    let shorter = SharedRuns::new(2, m, n, &[(1, 1, 2), (4, 6, 3)])?;
    println!("  the first a stop shorter: {}", check(&shorter));
    // a stretch left out is not seen: that none is missing rests on the walk, not the checker
    let fewer = SharedRuns::new(2, m, n, &[(4, 6, 3)])?;
    println!("  the first left out: {}", check(&fewer));

    // refused before any work
    let none = common_runs(&twelve, &seven, 0, cells);
    println!("no stop at all: {}", refusal(none));
    let short = common_runs(&twelve, &seven, 2, cells - 1);
    println!("a table one cell short: {}", refusal(short));
    Ok(())
}
