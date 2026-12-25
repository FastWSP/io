use fastwsp::ground::scan::{hits_bytes, hits_digest, verify, Hit, Matcher, Names};

// what the checker says of a list of hits: that it holds, or each reason it fails, a line each
fn verdict(reasons: &[String]) -> String {
    if reasons.is_empty() {
        "holds".to_string()
    } else {
        format!("fails\n  {}", reasons.join("\n  "))
    }
}

fn main() -> Result<(), fastwsp::Error> {
    // a line of a recipe, in ASCII so that an offset counts bytes and characters alike
    let line = "Cream the unsalted butter and brown sugar, then add flour and a pinch of salt";
    let text = line.as_bytes();
    // the names, each as bytes, in a table that may hold at most 100 nodes: it numbers them,
    // and a hit names one by its number
    let given = ["butter", "brown sugar", "sugar", "flour", "salt"];
    let names = Names::new(&given, 100)?;
    let named = |pattern: u32| {
        let name = names.name(pattern).expect("a name of the table");
        String::from_utf8_lossy(&name).to_string()
    };
    // a hit written out: its start, its end and its name; and the names of a list of hits
    let shown = |hit: &Hit| {
        let (start, end, name) = (hit.start(), hit.end(), named(hit.pattern()));
        format!("[{start}, {end}) {name}")
    };
    let which = |hits: &[Hit]| {
        let all: Vec<String> = hits.iter().map(|hit| named(hit.pattern())).collect();
        if all.is_empty() {
            "none".to_string()
        } else {
            all.join(", ")
        }
    };

    // a name stands where the byte on each side of it, if there is one, is outside the class:
    // under the class of the letters, sugar stands inside brown sugar and ends it; find gives
    // them all under a budget of 10 hits, and would refuse a line that held more
    let letters = b"abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ";
    let matcher = Matcher::new(names.clone(), letters);
    let hits = matcher.find(text, 10)?;
    let count = hits.len();
    println!("{count} hits in the line, by their end and then their start:");
    for hit in &hits {
        let piece = &line[hit.start() as usize..hit.end() as usize];
        println!("  {}: \"{piece}\"", shown(hit));
    }
    // as bytes: the line "hits 5", a space and a line feed, then each hit's three numbers,
    // 8 bytes each, little-endian; the digest is the SHA-256 of those bytes
    let size = hits_bytes(&hits).len();
    let digest = hits_digest(&hits);
    println!("8 + 24 x {count} = {size} bytes, digest {}", &digest[..16]);
    // with no class every occurrence stands: one more, salt inside unsalted
    let everywhere = Matcher::new(names.clone(), b"");
    let anywhere = everywhere.find(text, 10)?;
    let first = anywhere[0];
    let (start, end) = (first.start() as usize, first.end() as usize);
    let (before, after) = (&line[start - 1..start], &line[end..end + 1]);
    let between = format!("between \"{before}\" and \"{after}\"");
    let (all, extra) = (anywhere.len(), shown(&first));
    println!("with no class, {all} hits: the first, {extra}, {between}");

    // the line in pieces of 32 bytes, the first cut inside brown sugar: under the class a hit
    // is given by the push that reads the byte after it, or by the close
    println!("in pieces of 32 bytes, the state handed over as bytes after each:");
    let mut state = matcher.start();
    let mut joined = Vec::new();
    for at in (0..text.len()).step_by(32) {
        let chunk = &text[at..text.len().min(at + 32)];
        let (settled, read) = matcher.push(&mut state, chunk, 10)?;
        joined.extend(&settled);
        // the head line, the matcher's digest and three numbers, 64 bytes; the longest end of
        // the line read that begins a name; then a byte for each of the last 12 symbols read,
        // one more than the longest name, brown sugar
        let data = matcher.state_bytes(&state)?;
        state = matcher.read_state(&data)?;
        let piece = &line[at..at + read];
        let carried = String::from_utf8_lossy(&data[64..data.len() - 12]);
        let gave = which(&settled);
        println!("  \"{piece}\": {gave}; the state carries \"{carried}\"");
    }
    let closed = matcher.close(&state)?;
    let same = hits_digest(&[&joined[..], &closed[..]].concat()) == digest;
    let last = which(&closed);
    println!("the close gives {last}; the hits joined, the same digest: {same}");

    // a push stops before a byte whose hits would take its list past the budget, and says how
    // many bytes it read: under a budget of 1, before the comma that settles two at once
    let mut held = matcher.start();
    let (one, read) = matcher.push(&mut held, text, 1)?;
    let (gave, stop) = (which(&one), &line[read..read + 1]);
    println!("under a budget of 1: {gave}, {read} bytes read, before \"{stop}\"");
    // the most hits one byte can settle: under a budget of at least that a push reads a byte
    let most = matcher.most_at_once();
    let (two, more) = matcher.push(&mut held, &text[read..], most)?;
    let gave = which(&two);
    println!("under {most}, the most one byte can settle: {gave}, {more} bytes more");

    // the checker trusts no matcher: it holds each hit against the text and the names, then
    // counts the standing occurrences by a plain search
    let found = verdict(&verify(&names, letters, text, &hits));
    println!("the hits found: {found}");
    // without sugar, which ends brown sugar: each hit left is true; only the count fails
    let dropped = [&hits[..2], &hits[3..]].concat();
    let short = verdict(&verify(&names, letters, text, &dropped));
    println!("without sugar: {short}");
    // sugar, number 4 in byte order, where the text says flour: that hit fails on its own
    let mut forged = hits.clone();
    let sugar = names.number(b"sugar").expect("a name of the table");
    forged[3] = Hit::new(hits[3].start(), hits[3].end(), sugar);
    let wrong = verdict(&verify(&names, letters, text, &forged));
    println!("sugar for flour: {wrong}");
    Ok(())
}
