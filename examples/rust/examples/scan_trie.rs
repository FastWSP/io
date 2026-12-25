use fastwsp::ground::scan::Names;
use std::collections::HashSet;

// what a refusal says, or that the thing was accepted
fn refusal<T>(run: Result<T, fastwsp::Error>) -> String {
    match run {
        Ok(_) => "accepted".to_string(),
        Err(e) => format!("{}: {e}", e.name()),
    }
}

// the u64 written little-endian at a place in some bytes
fn le(data: &[u8], at: usize) -> u64 {
    let mut word = [0; 8];
    word.copy_from_slice(&data[at..at + 8]);
    u64::from_le_bytes(word)
}

fn main() -> Result<(), fastwsp::Error> {
    // the stops of a village bus in the order it calls at them, in ASCII so that a character
    // is a byte, as the names of a table that may hold at most 32 nodes
    let stops = [
        "Station",
        "Station Road",
        "Market",
        "Mill Lane",
        "Mill",
        "Millbrook",
    ];
    let table = Names::new(&stops, 32)?;
    // a node for the root and one for every distinct prefix of a stop that is not empty
    let mut prefixes = HashSet::new();
    for stop in stops {
        for end in 1..=stop.len() {
            prefixes.insert(&stop[..end]);
        }
    }
    let sizes = format!("{} stops in {} nodes", table.len(), table.nodes());
    println!("{sizes}: the root and {} other prefixes", prefixes.len());
    // numbered from 0 in increasing byte order, a name before every longer name it begins: a
    // space is byte 32, below every letter, so Mill Lane comes before Millbrook
    let names: Vec<String> = (0..table.len() as u32)
        .map(|i| {
            let name = table.name(i).expect("a number of the table");
            format!("{i} {}", String::from_utf8_lossy(&name))
        })
        .collect();
    let by_number = names.join(", ");
    println!("by number: {by_number}");
    // number is the inverse of name, whatever order the stops came in
    let numbers: Vec<String> = stops
        .iter()
        .map(|stop| {
            let number = table.number(stop.as_bytes()).expect("a stop of the table");
            format!("{stop} {number}")
        })
        .collect();
    let as_given = numbers.join(", ");
    println!("as given: {as_given}");
    // none where there is no answer: no stop is numbered 6; Mil begins three but is not one
    let six = match table.name(6) {
        Some(name) => String::from_utf8_lossy(&name).into_owned(),
        None => "none".to_string(),
    };
    let mil = match table.number(b"Mil") {
        Some(number) => number.to_string(),
        None => "none".to_string(),
    };
    println!("the stop numbered 6: {six}; the number of Mil: {mil}");

    // the longest stop that begins a text: of Station and Station Road, the longer; Mill, for
    // Millpond Farm, since a name is bytes and not a word; and none for Mile End
    println!("the longest stop that begins each text:");
    for text in ["Station Road North", "Millpond Farm", "Mile End"] {
        let stop = match table.longest_prefix(text.as_bytes()) {
            Some(longest) => {
                let name = table.name(longest).expect("a number of the table");
                format!("{longest} {}", String::from_utf8_lossy(&name))
            }
            None => "none".to_string(),
        };
        println!("  {text}: {stop}");
    }

    // its bytes: a head line of the count and the tail's length, padded with spaces so that it
    // and its line feed fill a multiple of 8 bytes; two u64 a name, how many leading bytes it
    // shares with the name before and how many more it has; then the tail, those further
    // bytes in order, one for each node but the root
    let data = table.bytes();
    let head = data.iter().take_while(|&&b| b != b'\n').count() + 1;
    let line = String::from_utf8_lossy(&data[..head - 1]);
    let end = head + 16 * table.len();
    let pairs: Vec<String> = (head..end)
        .step_by(16)
        .map(|at| format!("({}, {})", le(&data, at), le(&data, at + 8)))
        .collect();
    let listed = pairs.join(", ");
    let tail = String::from_utf8_lossy(&data[end..]);
    let (count, rest, total) = (table.len(), tail.len(), data.len());
    let size = format!("{head} + 16 x {count} + {rest} = {total} bytes");
    println!("{size}: the head \"{line}\" and its line feed,");
    println!("  the pairs {listed},");
    println!("  and the tail \"{tail}\"");
    // on the way back the bus calls at them in reverse: the same bytes, and so the same
    // digest, their SHA-256; Names::read reads only what bytes() writes
    let back: Vec<&str> = stops.iter().rev().copied().collect();
    let returning = Names::new(&back, 32)?;
    let same_bytes = returning.bytes() == data;
    let digest = table.digest();
    let same_digest = returning.digest() == digest;
    println!("on the way back, the same bytes: {same_bytes}, the same digest: {same_digest}");
    let read = Names::read(&data, 32)?;
    let same = read.digest() == digest;
    println!("digest {}, read back the same: {same}", &digest[..16]);

    // refused before the table is made: a stop of no bytes, Station given twice, and room for
    // 31 nodes, one fewer than they need
    let empty = refusal(Names::new(&[&stops[..], &[""]].concat(), 32));
    let twice = refusal(Names::new(&[&stops[..], &["Station"]].concat(), 32));
    let fewer = refusal(Names::new(&stops, 31));
    println!("a stop of no bytes, Station twice, and room for 31 nodes:");
    for reason in [empty, twice, fewer] {
        println!("  {reason}");
    }
    Ok(())
}
