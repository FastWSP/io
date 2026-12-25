use fastwsp::ground::align::{common_runs, overlap, Overlap};

// what a refusal says, or that the thing was accepted
fn refusal<T>(run: Result<T, fastwsp::Error>) -> String {
    match run {
        Ok(_) => "holds".to_string(),
        Err(e) => format!("{}: {e}", e.name()),
    }
}

// the counts an overlap holds, written out
fn counts(o: &Overlap) -> String {
    let (a, b) = (o.first_distinct(), o.second_distinct());
    format!("{a} and {b}, {} in both", o.shared())
}

fn main() -> Result<(), fastwsp::Error> {
    // two forecasts for the same day: the words are the tokens, each compared whole
    let monday = "rain in the morning then sun in the afternoon and rain again at night";
    let tuesday = "sun in the morning then rain in the afternoon and sun again at night";
    let first: Vec<&str> = monday.split(' ').collect();
    let second: Vec<&str> = tuesday.split(' ').collect();
    let (m, n) = (first.len() as u64, second.len() as u64);
    // the caller states the most words it allows read: every window of three of both, once
    let windows = m - 2 + (n - 2);
    let cells = windows * 3;

    // a window is three words in a row; each forecast's different windows, and those in both
    let three = overlap(&first, &second, 3, cells)?;
    let (held, pairs) = (counts(&three), three.pairs());
    println!("windows of three words: {held}, {pairs} places alike");
    let in_first = format!("the first in the second {}", three.first_contained()?);
    println!("  alike: {}; {in_first}", three.resemblance()?);
    let bytes = three.bytes();
    println!("  {} bytes, digest {}", bytes.len(), &three.digest()[..16]);
    // a window of one word: the same words, so the two forecasts are alike in full
    let one = overlap(&first, &second, 1, cells)?;
    let alike = one.resemblance()?;
    println!("windows of one word: {}, alike: {alike}", counts(&one));

    // a shorter forecast is held whole in the first: every window of it is one of the first's
    let later: Vec<&str> = "sun in the afternoon".split(' ').collect();
    let part = overlap(&later, &first, 3, cells)?;
    let (a, b) = (part.first_contained()?, part.second_contained()?);
    println!("sun in the afternoon, in the first: {a}, the first in it {b}");

    // checked by a count by equality alone, with no order and no sort;
    // it compares every two windows: the windows of both, squared, times the width
    let most = windows * windows * 3;
    let recount = |o: &Overlap| refusal(o.check(&first, &second, most));
    println!("  the counts recounted: {}", recount(&three));
    let forged = Overlap::new(3, m, n, 12, 12, 8, 8)?;
    println!("  one shared too many: {}", recount(&forged));
    // and the places alike tied to the runs the two forecasts share, reading no word
    let table = (m + 1) * (n + 1);
    let runs = common_runs(&first, &second, 3, table)?;
    let tied = refusal(three.check_runs(&runs));
    println!("  tied to the {} shared runs: {tied}", runs.count());
    let extra = Overlap::new(3, m, n, 12, 12, 7, 8)?;
    println!("  a place too many: {}", refusal(extra.check_runs(&runs)));

    // over no window a ratio is nothing over nothing, which is refused, never 0 or 1
    let wide = overlap(&later, &later, 5, cells)?;
    let none = refusal(wide.resemblance());
    println!("windows of five words: {}, alike: {none}", counts(&wide));
    let zero = overlap(&first, &second, 0, cells);
    println!("a window of no word: {}", refusal(zero));
    Ok(())
}
