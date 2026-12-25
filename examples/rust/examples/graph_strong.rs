use fastwsp::ground::graph::{strong_check, strong_components, Rows, StrongComponents};
use std::collections::HashMap;

// what a refusal says, or that the thing was accepted
fn refusal<T>(run: Result<T, fastwsp::Error>) -> String {
    match run {
        Ok(_) => "holds".to_string(),
        Err(e) => format!("{}: {e}", e.name()),
    }
}

fn main() -> Result<(), fastwsp::Error> {
    // a town centre after the new plan of one-way streets: each street runs from a place to
    // another or round back to it, with the minutes it takes, which the parts never read
    let places = [
        "the station",
        "the square",
        "the church",
        "the market",
        "the park",
        "the harbour",
        "the library",
        "the hospital",
    ];
    let at: HashMap<&str, usize> = places.iter().enumerate().map(|(i, &n)| (n, i)).collect();
    let streets = [
        ("the station", "the square", 4),
        ("the square", "the church", 2),
        ("the church", "the market", 3),
        ("the market", "the square", 2),
        ("the market", "the park", 5),
        ("the park", "the harbour", 3),
        ("the harbour", "the park", 3),
        ("the church", "the library", 2),
        ("the park", "the hospital", 4),
        ("the hospital", "the hospital", 1),
    ];
    let edges: Vec<(usize, usize, u64)> =
        streets.iter().map(|&(u, v, m)| (at[u], at[v], m)).collect();
    let rows = Rows::from_counts(places.len(), &edges)?;

    // the places that reach each other both ways, each part numbered so that every street
    // between two parts runs from a lower number to a higher
    let parts = strong_components(&rows);
    let (part, order) = (parts.part(), parts.order());
    let count = format!("{} parts among {} places", parts.count(), parts.nodes());
    println!("{count}, in an order the streets follow:");
    for k in 0..parts.count() as u32 {
        let inside: Vec<&str> = order
            .iter()
            .filter(|&&v| part[v as usize] == k)
            .map(|&v| places[v as usize])
            .collect();
        println!("  {k}: {}", inside.join(", "));
    }
    // each place is reached from its part's least place, and reaches it, by the fewest streets
    let (out_depth, in_depth) = (parts.out_depth(), parts.in_depth());
    for name in ["the church", "the market"] {
        let v = at[name];
        let (from, back) = (out_depth[v], in_depth[v]);
        println!("  {name}: {from} from the square, {back} back to it");
    }
    // a way round, in the part of least number that has one, from its least place
    let way: Vec<&str> = parts.cycle().iter().map(|&v| places[v as usize]).collect();
    println!("a way round: {}, and back", way.join(", "));
    let bytes = parts.bytes();
    println!("  {} bytes, digest {}", bytes.len(), &parts.digest()[..16]);

    // the checker reads the streets and the parts and nothing else
    let held = refusal(strong_check(&rows, &parts));
    println!("  the parts checked: {held}");
    // the library's part and the harbour's swapped: no street joins them, so both orders hold
    let with = |part: Vec<u32>| {
        let outs = (parts.out_parent().to_vec(), out_depth.to_vec());
        let ins = (parts.in_parent().to_vec(), in_depth.to_vec());
        let cycle = parts.cycle().to_vec();
        StrongComponents::from_parts(part, outs.0, outs.1, ins.0, ins.1, cycle)
    };
    let swap = part.iter().map(|&k| match k {
        2 => 3,
        3 => 2,
        _ => k,
    });
    let other = with(swap.collect())?;
    let held = refusal(strong_check(&rows, &other));
    println!("  the harbour before the library: {held}");
    // the station's part and the square's swapped: the street between them runs backwards
    let back = part.iter().map(|&k| match k {
        0 => 1,
        1 => 0,
        _ => k,
    });
    let wrong = with(back.collect())?;
    let held = refusal(strong_check(&rows, &wrong));
    println!("  the square before the station: {held}");

    // refused: lists of unequal lengths, and a part numbered past the places
    println!("a place left out: {}", refusal(with(part[1..].to_vec())));
    let mut past = part.to_vec();
    past[0] = 8;
    println!("a part numbered 8: {}", refusal(with(past)));
    Ok(())
}
