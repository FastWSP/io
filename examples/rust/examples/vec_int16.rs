use fastwsp::ground::num::Rational;
use fastwsp::ground::vec::{Int16Vectors, Int8Vectors};

// what a refusal says, or that the thing was accepted
fn refusal<T>(run: Result<T, fastwsp::Error>) -> String {
    match run {
        Ok(_) => "accepted".to_string(),
        Err(e) => format!("{}: {e}", e.name()),
    }
}

// an exact number as a decimal to four places, rounded down, or up where asked
fn decimal(x: &Rational, up: bool) -> String {
    let q = x.denominator();
    let n = (x.numerator() * 10000 + if up { q - 1 } else { 0 }) / q;
    format!("{}.{:04}", n / 10000, n % 10000)
}

fn joined<T: ToString>(xs: &[T]) -> String {
    let parts: Vec<String> = xs.iter().map(|x| x.to_string()).collect();
    parts.join(" ")
}

fn main() -> Result<(), fastwsp::Error> {
    // the bakery's three loaves, each its grams of flour and of salt: the baker's own, the
    // school's and the tea room's; which is nearest the baker's in its share of salt?
    let loaves = [1000, 4, 1000, 5, 1000, 2];
    let names = ["the baker's", "the school's", "the tea room's"];
    let wide = Int16Vectors::from_i64(2, &loaves)?;
    let narrow = Int8Vectors::from_i64(2, &loaves)?;
    for (i, name) in names.iter().enumerate() {
        let (m, e) = wide.scale(i)?;
        let codes = format!("int16 codes {}, scale {m}·2^{e}", joined(wide.row(i)?));
        println!("{name}: {codes}; int8 codes {}", joined(narrow.row(i)?));
    }
    // the cosine with the baker's loaf at 30 binary places: in 16 bits the school's is the
    // nearer, as it truly is; in 8 bits its codes are the baker's, and its cosine is exactly 1
    let told = |cosines: Vec<Option<i128>>| -> String {
        let shown = |c: Option<i128>| c.map_or_else(|| "none".to_string(), |c| c.to_string());
        let mut parts = Vec::new();
        for (name, c) in names.iter().zip(cosines) {
            parts.push(format!("{name} {}", shown(c)));
        }
        parts.join(", ")
    };
    println!("cosines with the baker's at 30 places");
    println!("  in 16 bits: {}", told(wide.cosines(0, &wide, 30)?));
    println!("  in 8 bits: {}", told(narrow.cosines(0, &narrow, 30)?));

    // the baker's and the school's: the similarity the codes give, exact, and how far it may
    // lie from the true 1000020, rounded up; the 16-bit bound is at most the 8-bit one
    let (sim, bound) = (wide.similarity(0, &wide, 1)?, wide.bound(0, &wide, 1)?);
    let (sim, bound) = (decimal(&sim, false), decimal(&bound, true));
    println!("similarity {sim}, within {bound}");
    let sim8 = decimal(&narrow.similarity(0, &narrow, 1)?, false);
    let bound8 = decimal(&narrow.bound(0, &narrow, 1)?, true);
    println!("  in 8 bits: {sim8}, within {bound8}");

    // the codes as bytes and their digest, read back, and the same loaves given as pairs
    let (length, digest) = (wide.bytes().len(), wide.digest());
    let size = format!("{length} bytes, digest {}", &digest[..16]);
    let back = Int16Vectors::read(&wide.bytes())?.digest() == digest;
    println!("the loaves: {size}; read back the same: {back}");
    let row = |salt: i64| vec![(0, 1000), (1, salt)];
    let rows: Vec<Vec<(u64, i64)>> = [4, 5, 2].into_iter().map(row).collect();
    let same = Int16Vectors::from_sparse(2, &rows)?.digest() == digest;
    println!("  given as pairs, the same digest: {same}");

    // refused: a loaf missing its salt, a weight that is not finite, a loaf of three numbers
    // set beside the baker's, and the cosine of a loaf of nothing
    let three = Int16Vectors::from_i64(3, &[1000, 4, 2])?;
    let empty = Int16Vectors::from_i64(2, &[0, 0, 1000, 4])?;
    let five = refusal(Int16Vectors::from_i64(2, &[1000, 4, 1000, 5, 1000]));
    println!("five numbers: {five}");
    let endless = refusal(Int16Vectors::from_f64(2, &[1000.0, f64::INFINITY]));
    println!("endless salt: {endless}");
    let beside = refusal(wide.code_dot(0, &three, 0));
    println!("three numbers: {beside}");
    let nothing = refusal(empty.cosine(0, &empty, 1, 30));
    println!("nothing: {nothing}");
    Ok(())
}
