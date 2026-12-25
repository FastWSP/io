use fastwsp::ground::lex::{PunktFold, Splitter};

// what a refusal says, or that the thing was accepted
fn refusal<T>(run: Result<T, fastwsp::Error>) -> String {
    match run {
        Ok(_) => "accepted".to_string(),
        Err(e) => format!("{}: {e}", e.name()),
    }
}

fn main() -> Result<(), fastwsp::Error> {
    // a fold takes only its full stop from these rules, their first terminator
    let splitter = Splitter::read(
        "splitter\nterminators . ! ?\nclosers \" ' )\nopeners \" ' (\nabbreviations\n\
         initials no\nlist-markers\napostrophes '\njoiners . ,",
    )?;
    // a small surgery's notes of one day, in ASCII, a text each: three by noon, then two more
    let notes = [
        "Dr. Shaw saw Mrs. Hill at nine.",
        "Mrs. Hill went to St. Anne's for a scan.",
        "Dr. Shaw rang Dr. Rao at ten.",
        "Mr. Lee came in at two. Dr. Rao saw him.",
        "St. Anne's sent the scan back to Dr. Shaw.",
    ];
    let (morning, afternoon) = notes.split_at(3);

    // the front desk folds the morning's notes and writes the fold as its record: a field is
    // a name, a space, its value's length in bytes, a line feed, the value and a line feed; no
    // value here holds one, so each field is two lines, printed here on one, a line feed as \n
    let mut desk = PunktFold::new(&splitter);
    for note in morning {
        desk.add(note)?;
    }
    let record = desk.bytes();
    let text = String::from_utf8_lossy(&record);
    let lines: Vec<&str> = text.split('\n').collect();
    let fields = (lines.len() - 1) / 2;
    println!(
        "the morning's record: {} bytes in {fields} fields, the first ten",
        record.len()
    );
    // the six fields every Punkt fold has, then a type field for each type held, ascending
    // by its word: its tokens with a full stop, those without, and the word, lower-cased
    for i in (0..20).step_by(2) {
        println!("  {}\\n{}\\n", lines[i], lines[i + 1]);
    }

    // the office reads the record and adds the afternoon's notes: the digest is that of the
    // day's fold made in one piece. The cut is between two add calls, never inside a text
    let mut office = PunktFold::read(&record)?;
    for note in afternoon {
        office.add(note)?;
    }
    let mut day = PunktFold::new(&splitter);
    for note in notes {
        day.add(note)?;
    }
    let digest = day.digest();
    let same = office.digest() == digest;
    println!("the day folded in one piece: digest {}", &digest[..16]);
    println!("read in the office and gone on with, the same: {same}");
    // decided as any fold is, it learns dr and st, and not mrs or mr, which score under 3/10
    let learnt = office.result()?.abbreviations().join(", ");
    println!("learnt in the office: {learnt}");

    // two parts, each written and read, merge to the digest of the whole
    let mut later = PunktFold::new(&splitter);
    for note in afternoon {
        later.add(note)?;
    }
    let mut merged = PunktFold::read(&record)?;
    let part = PunktFold::read(&later.bytes())?;
    merged.merge(&part)?;
    let alike = merged.digest() == digest;
    println!("the two parts' records read and merged, the same digest: {alike}");

    // PunktFold::read trusts none of the bytes. Each forged record has one value changed for
    // another of the same length, so that its fields still read
    let forged = |from: &str, to: &str| text.replace(from, to).into_bytes();
    // 6/20 is the threshold's number, not its one spelling: the fold read writes other bytes
    let spelt = refusal(PunktFold::read(&forged("3/10", "6/20")));
    println!("the threshold written 6/20: {spelt}");
    // one of dr's tokens with a full stop moved to those without: periods is then not the sum
    // of the types' tokens with a full stop, and the refusal names it
    let moved = refusal(PunktFold::read(&forged("3 0 dr", "2 1 dr")));
    println!("dr counted 2 times with a full stop and once without: {moved}");
    Ok(())
}
