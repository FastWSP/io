use fastwsp::ground::span::{check_index, Unit, UnitIndex};

// what a refusal says, or that the thing was accepted
fn refusal<T>(run: Result<T, fastwsp::Error>) -> String {
    match run {
        Ok(_) => "accepted".to_string(),
        Err(e) => format!("{}: {e}", e.name()),
    }
}

// each boundary of a text in a unit, found from its count of scalar values, the end included
fn row(index: &UnitIndex, text: &str, unit: Unit) -> Result<String, fastwsp::Error> {
    let mut offsets = String::new();
    for s in 0..=index.len(Unit::Scalar) {
        let offset = index.convert(text, s, Unit::Scalar, unit)?;
        offsets.push_str(&format!("{offset:3}"));
    }
    Ok(offsets)
}

fn main() -> Result<(), fastwsp::Error> {
    // a café's sign with a character of each width in UTF-8: "C" is 1 byte, "é" 2, "€" 3,
    // and the cake, from beyond U+FFFF, 4; the index keeps a mark every 4 bytes
    let line = "Café 🍰 4€";
    let index = UnitIndex::new(line, 4)?;
    let units = [
        (Unit::Byte, "bytes"),
        (Unit::Scalar, "scalar values"),
        (Unit::Utf16, "UTF-16 units"),
    ];
    let lengths: Vec<String> = units
        .iter()
        .map(|&(unit, words)| format!("{} {words}", index.len(unit)))
        .collect();
    println!("{line}: {}", lengths.join(", "));

    // a boundary is a place between two characters, the same place in all three units:
    // bytes as Rust and a file count them, scalar values as Python, UTF-16 units as JavaScript
    for &(unit, words) in &units {
        let offsets = row(&index, line, unit)?;
        println!("  {words:13}{offsets}");
    }

    // the price begins at byte 11: in the other two units, and from UTF-16 units back to bytes
    let price = 11;
    let at_scalar = index.convert(line, price, Unit::Byte, Unit::Scalar)?;
    let at_unit = index.convert(line, price, Unit::Byte, Unit::Utf16)?;
    let at_byte = index.convert(line, at_unit, Unit::Utf16, Unit::Byte)?;
    let both = format!("scalar value {at_scalar} and UTF-16 unit {at_unit}");
    println!("the price begins at byte {price}, {both}; unit {at_unit} is byte {at_byte}");

    // byte 8 falls inside the cake: refused, the reason giving the two boundaries beside it
    let cut = refusal(index.convert(line, 8, Unit::Byte, Unit::Scalar));
    println!("byte 8: {cut}");
    // neighbours gives the same two; UTF-16 offset 6 falls between the cake's two units
    let (before, after) = index.neighbours(line, 8, Unit::Byte)?;
    let (low, high) = index.neighbours(line, 6, Unit::Utf16)?;
    println!("beside byte 8: {before} and {after}; beside UTF-16 unit 6: {low} and {high}");

    // the stride changes the index and never an answer: at a stride of 1, a mark for each byte
    let fine = UnitIndex::new(line, 1)?;
    let marks = format!("{} marks at a stride of {}", index.marks(), index.stride());
    println!("{marks}, {} at a stride of {}", fine.marks(), fine.stride());
    let mut alike = true;
    for &(unit, _) in &units {
        alike = alike && row(&fine, line, unit)? == row(&index, line, unit)?;
    }
    let cut_alike = refusal(fine.convert(line, 8, Unit::Byte, Unit::Scalar)) == cut;
    println!("both give the same boundaries: {alike}, the same refusal: {cut_alike}");

    // the index holds no copy of the text: check_index says whether it is the index of a text
    let own = check_index(line, &index);
    // "€" before the "4": 15 bytes again, and other boundaries
    let other = "Café 🍰 €4";
    let others = check_index(other, &index);
    println!("the index is the index of {line}: {own}, and of {other}: {others}");

    // an index has one byte form, 53 bytes and 24 a mark, named by its SHA-256
    let data = index.bytes();
    let size = format!("53 + 24 x {} = {} bytes", index.marks(), data.len());
    let digest = index.digest();
    let back = UnitIndex::read(&data)?;
    let same = back.digest() == digest;
    println!(
        "{size}, digest {}, read back the same: {same}",
        &digest[..16]
    );
    Ok(())
}
