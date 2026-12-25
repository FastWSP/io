use fastwsp::measure::ledger::{verify_claim, Claim, Ledger, Verdict};

// what a refusal says, or that the thing was accepted
fn refusal<T>(run: Result<T, fastwsp::Error>) -> String {
    match run {
        Ok(_) => "accepted".to_string(),
        Err(e) => format!("{}: {e}", e.name()),
    }
}

// what a checker says: that it holds, or its first reason
fn verdict(reasons: &[String]) -> String {
    match reasons.first() {
        Some(reason) => format!("fails: {reason}"),
        None => "holds".to_string(),
    }
}

fn main() -> Result<(), fastwsp::Error> {
    // the village show's weigh-in: an entry's claim is a line of text, its certificate the
    // scale's ticket; the steward checked it apart, and only the verdict is handed in
    let scale = "the steward's scale";
    let claim = b"marrow, entry 7: 4.2 kg";
    let ticket = b"scale 2 at 10:40: 4.21 kg";
    let marrow = Claim::new(claim, ticket, scale, Verdict::Holds, vec![])?;
    let said = marrow.verdict().as_str();
    println!("the marrow: {said}, {} reasons", marrow.reasons().len());
    // the record keeps each one's SHA-256 and length, not its bytes
    let kept = |digest: &str, n: u64| format!("{}, {n} bytes", &digest[..16]);
    println!("  claim {}", kept(marrow.claim(), marrow.claim_bytes()));
    let held = kept(marrow.certificate(), marrow.certificate_bytes());
    println!("  ticket {held}");
    let record = marrow.bytes();
    let fields = marrow.record().fields.len();
    let shape = format!("claim, {fields} fields, {} bytes", record.len());
    println!("  record: {shape}, digest {}", &marrow.digest()[..16]);
    // so a ticket of a million bytes makes the record longer only by the digits of its length
    let long = Claim::new(claim, &vec![0; 1000000], scale, Verdict::Holds, vec![])?;
    let n = long.bytes().len();
    println!("  with a ticket of 1000000 bytes: {n} bytes");

    // the three other verdicts, none folded into another: refused with its reasons,
    // unevaluated with the words of the refusal the checker met, and nothing, with no reason
    let onion = Claim::new(
        b"onion, entry 3: the heaviest of its class",
        b"entries 1 to 5 weighed",
        scale,
        Verdict::Refused,
        vec!["entry 5 is heavier: 1.31 kg, not 1.27 kg".to_string()],
    )?;
    let pumpkin = Claim::new(
        b"pumpkin, entry 9: 31 kg",
        b"",
        scale,
        Verdict::Unevaluated,
        vec!["OutsideDomain: a weight is not defined here: above 30 kg".to_string()],
    )?;
    let leeks = Claim::new(
        b"leeks: the longest of the class",
        b"",
        scale,
        Verdict::Nothing,
        vec![],
    )?;
    for (name, c) in [("onion", &onion), ("pumpkin", &pumpkin), ("leeks", &leeks)] {
        let first = match c.reasons().first() {
            Some(reason) => format!(": {reason}"),
            None => String::new(),
        };
        println!("the {name}: {}{first}", c.verdict().as_str());
    }

    // each record chains like any other, by its kind and its fields; with the marrow's alone
    // the ledger's head is the record's own digest
    let mut ledger = Ledger::new();
    for c in [&marrow, &onion, &pumpkin, &leeks] {
        ledger.append(&c.record())?;
    }
    let n = ledger.records().len();
    let head = ledger.head();
    println!("the show's ledger: {n} records, head {}", &head[..16]);
    let mut alone = Ledger::new();
    alone.append(&marrow.record())?;
    let same = alone.head() == marrow.digest();
    println!("  the marrow's alone: head is its digest: {same}");

    // checking the check: the record against the bytes brought again, the checker's name,
    // the verdict and the reasons; swap two digits of the ticket and it no longer holds
    let again = verify_claim(&record, claim, ticket, scale, Verdict::Holds, &[])?;
    println!("the marrow's record: {}", verdict(&again));
    let swapped = b"scale 2 at 10:40: 4.12 kg";
    let other = verify_claim(&record, claim, swapped, scale, Verdict::Holds, &[])?;
    let other = verdict(&other);
    println!("  against a ticket with two digits swapped: {other}");
    let light = ["too light".to_string()];
    let refused = verify_claim(&record, claim, ticket, scale, Verdict::Refused, &light)?;
    println!("  read as refused: {}", verdict(&refused));

    // refused: holds with a reason, a checker with no name, and a word that is no verdict
    let close = vec!["close".to_string()];
    let close = refusal(Claim::new(claim, ticket, scale, Verdict::Holds, close));
    println!("holds with a reason: {close}");
    let nameless = Claim::new(claim, ticket, "", Verdict::Holds, vec![]);
    println!("no checker: {}", refusal(nameless));
    println!("\"maybe\": {}", refusal(Verdict::read("maybe")));
    Ok(())
}
