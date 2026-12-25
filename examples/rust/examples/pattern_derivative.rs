use fastwsp::ground::pattern::{check_spans, simulate, Automaton, Pattern};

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
    // a bakery's day as a log, one letter an event: l the oven lit, b a batch of bread out,
    // x the oven out; a text is its symbols, here the bytes of the log
    let one = |c: char| Pattern::symbols(&[(c as u32, c as u32)]);
    let any = Pattern::nothing().complement()?;
    // the rule, (IxIbI)′ in the paper's notation with I for anything: no batch comes out once
    // the oven is out
    let parts = [any.clone(), one('x')?, any.clone(), one('b')?, any.clone()];
    let rule = Pattern::seq(&parts)?.complement()?;
    let day = Automaton::compile(&rule, 16)?;
    let letters = day.cuts().len();
    println!(
        "the rule: {} nodes, {} states, {letters} letters",
        rule.nodes(),
        day.states()
    );
    // the automaton's own lines: the letters' first symbols, then each state, whether it
    // accepts, whether it can still reach one that does, and its next state by each letter
    for line in day.text().trim_end().split('\n').skip(3) {
        println!("  {line}");
    }
    for log in ["lbbbx", "lbbxlb", "lbxx"] {
        let kept = if day.matches(log.as_bytes()) {
            "kept"
        } else {
            "broken"
        };
        let dead = match day.dead_at(log.as_bytes()) {
            None => "never dead".to_string(),
            Some(at) => format!("dead after {at}"),
        };
        println!("  {log}: {kept}, {dead}");
    }

    // the derivative by a symbol is the pattern of what may follow it: after an x, a b breaks
    // the rule and an l does not
    let after_x = rule.derivative(120)?;
    let then = |c: char| after_x.derivative(c as u32).map(|d| d.nullable());
    let follows = format!("then b: {}, then l: {}", then('b')?, then('l')?);
    let kind = after_x.kind().as_str();
    println!("after x: {kind}, {} nodes; {follows}", after_x.nodes());
    // the second matcher takes no derivative and must agree: the rule matches x and then a
    // text exactly where what may follow an x matches that text
    for rest in ["lb", "ll"] {
        let whole = simulate(&rule, format!("x{rest}").as_bytes())?;
        let alone = simulate(&after_x, rest.as_bytes())?;
        println!("  x{rest}: {whole}, {rest} after x: {alone}");
    }
    // one normal form: the rule with itself, and the rule's double negation, are the rule
    let again = Pattern::both(&[rule.clone(), rule.complement()?.complement()?])?;
    let same = again.digest() == rule.digest();
    println!("it and its double negation: the rule itself: {same}");

    // to find: the runs of batches, leftmost and longest, in a week's logs on one line
    let run = Pattern::seq(&[one('b')?, one('b')?.star()?])?;
    let find = Automaton::compile(&run, 16)?;
    let week: &[u8] = b"lbbx lbx lbbbx";
    let spans = find.spans(week, 1000)?;
    let runs: Vec<String> = spans.iter().map(|(s, e)| format!("{s}..{e}")).collect();
    println!("runs of b: {}", runs.join(", "));
    // the checker reads the pattern, not the automaton: the true list holds, a run cut short
    // is found
    println!("  the runs: {}", verdict(&check_spans(&run, week, &spans)?));
    let mut short = spans.clone();
    short[0] = (1, 2);
    println!(
        "  a run cut short: {}",
        verdict(&check_spans(&run, week, &short)?)
    );

    // a pattern's bytes are its text, and read back it is the same value; a text not in the
    // normal form is refused
    let text = run.text();
    let lines: Vec<&str> = text.trim_end().split('\n').collect();
    println!("b b*: {}", lines.join("; "));
    let back = Pattern::read(&text)?;
    let read = back.digest() == run.digest();
    println!("  {} bytes, read back the same: {read}", run.bytes().len());
    let unsorted = "pattern\nclass 98-98\nclass 120-120\nalt 2\n";
    println!("  unsorted: {}", refusal(Pattern::read(unsorted)));
    let digest = day.digest();
    let length = day.bytes().len();
    println!(
        "the rule's automaton: {length} bytes, digest {}",
        &digest[..16]
    );

    // refused: a budget below the rule's states, and a range that runs backwards
    println!("2 states: {}", refusal(Automaton::compile(&rule, 2)));
    println!("z to a: {}", refusal(Pattern::symbols(&[(122, 97)])));
    Ok(())
}
