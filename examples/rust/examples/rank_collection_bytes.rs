use fastwsp::measure::rank::Collection;

// what a refusal says, or that the thing was accepted
fn refusal<T>(run: Result<T, fastwsp::Error>) -> String {
    match run {
        Ok(_) => "accepted".to_string(),
        Err(e) => format!("{}: {e}", e.name()),
    }
}

// the collection of some documents, added one at a time
fn fold(documents: &[&[usize]]) -> Result<Collection, fastwsp::Error> {
    let mut collection = Collection::new();
    for document in documents {
        collection.add(document)?;
    }
    Ok(collection)
}

// a ledger field: a name, a space, its value's length in bytes, a line feed, the value
// and a line feed (every value here is ASCII, a byte a character)
fn field(name: &str, value: &str) -> String {
    format!("{name} {}\n{value}\n", value.len())
}

fn main() -> Result<(), fastwsp::Error> {
    // a small bookshop's books on two shelves, each the terms of its blurb by their index in
    // this list, a term again for each time it occurs
    let terms = ["sea", "ship", "storm", "garden", "rose", "bee"];
    let upper: [&[usize]; 3] = [&[0, 1, 0], &[1, 2, 1], &[2, 0, 2]];
    let lower: [&[usize]; 3] = [&[3, 4, 4], &[5, 3, 5], &[0, 3, 3]];
    let named: Vec<String> = terms
        .iter()
        .enumerate()
        .map(|(index, term)| format!("{index} {term}"))
        .collect();
    println!("terms {}", named.join(", "));

    // each shelf is counted where it stands and its counts written, to be carried
    let upper_counts = fold(&upper)?;
    let lower_counts = fold(&lower)?;
    let upper_bytes = upper_counts.bytes();
    let lower_bytes = lower_counts.bytes();
    // where the two meet, each is read and the two merged
    let mut met = Collection::read(&upper_bytes)?;
    let lower_read = Collection::read(&lower_bytes)?;
    met.merge(&lower_read)?;
    let sizes = format!("{} and {} bytes", upper_bytes.len(), lower_bytes.len());
    println!("the two shelves' counts, written in {sizes}, read and merged where they meet");
    // the digest is the SHA-256 of the bytes: the six books counted in one piece have the same
    let digest = met.digest();
    let whole = fold(&[upper, lower].concat())?;
    let same = whole.digest() == digest;
    println!(
        "digest {}, the six counted in one piece the same: {same}",
        &digest[..16]
    );

    // the record's fields: record collection; documents; length; then one term a term held,
    // ascending by its index, as <index> <documents that contain it>
    let data = met.bytes();
    let text = String::from_utf8_lossy(&data);
    // no value here holds a line feed, so the lines pair up: name and length, value
    let lines: Vec<&str> = text.split('\n').collect();
    println!(
        "the record, {} bytes, a field a line, a line feed written \\n:",
        data.len()
    );
    for pair in lines.chunks_exact(2) {
        println!("  {}\\n{}\\n", pair[0], pair[1]);
    }

    // read trusts none of the bytes: a term in more documents than there are is refused
    let forged = text.replace(&field("term", "1 2"), &field("term", "1 7"));
    let in_seven = refusal(Collection::read(forged.as_bytes()));
    println!("ship in 7 of the 6 books: {in_seven}");
    // a value read is safe to go on with: at 2^64 - 1 documents and length, the most a count
    // holds, one more document is refused as an overflow, and nothing is counted
    let most = u64::MAX.to_string();
    let counts = field("documents", &most) + &field("length", &most);
    let mut full = Collection::read((field("record", "collection") + &counts).as_bytes())?;
    let before = full.digest();
    let more = refusal(full.add(&[0]));
    let unchanged = full.digest() == before;
    println!("{most} documents and one more: {more}; unchanged: {unchanged}");
    Ok(())
}
