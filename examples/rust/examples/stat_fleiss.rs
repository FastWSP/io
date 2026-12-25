use fastwsp::measure::stat::{inter_coder, many_coders, verify_many_coders, ManyCodersFold};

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

fn joined(counts: &[u64], by: &str) -> String {
    let parts: Vec<String> = counts.iter().map(|c| c.to_string()).collect();
    parts.join(by)
}

fn main() -> Result<(), fastwsp::Error> {
    // three judges at the village show grade each of eight jars of jam 0 gold, 1 silver or
    // 2 nothing; a row counts how many judges put the jar in each, and every row sums to 3
    let judged: [[usize; 3]; 8] = [
        [0, 0, 0],
        [0, 1, 0],
        [1, 1, 1],
        [2, 1, 2],
        [2, 2, 2],
        [1, 0, 1],
        [2, 2, 1],
        [0, 0, 0],
    ];
    let count = |labels: &[usize], g: usize| labels.iter().filter(|&&l| l == g).count() as u64;
    let row_of = |labels: &[usize]| -> Vec<u64> { (0..3).map(|g| count(labels, g)).collect() };
    let table: Vec<Vec<u64>> = judged.iter().map(|labels| row_of(labels)).collect();
    let rows: Vec<String> = table.iter().map(|row| joined(row, "")).collect();
    println!("the rows: {}", rows.join(" "));
    let jam = many_coders(&table, 3)?;
    let grades = joined(jam.counts(), " ");
    let agreeing = jam.agreeing();
    let counts = format!("counts {grades}, {agreeing} agreeing pairs of judgements");
    println!("{} jars, {} judges: {counts}", jam.items(), jam.coders());
    let (observed, expected, pi) = (jam.observed(), jam.expected(), jam.pi());
    println!("  observed {observed}, by chance {expected}, pi {pi}");
    let digest = jam.digest();
    println!("  {} bytes, digest {}", jam.bytes().len(), &digest[..16]);

    // the fold holds the count of each grade, never the jars: the judges' labels a jar at a
    // time, in any order, give the same value, and so do two halves of the table merged
    let mut fold = ManyCodersFold::new(3, 3)?;
    for labels in &judged {
        let reversed: Vec<usize> = labels.iter().rev().copied().collect();
        fold.add_labels(&reversed)?;
    }
    let same = fold.result()? == jam;
    println!("folded from the labels: the same: {same}");
    let (mut front, mut back) = (ManyCodersFold::new(3, 3)?, ManyCodersFold::new(3, 3)?);
    for (i, row) in table.iter().enumerate() {
        let half = if i < 4 { &mut front } else { &mut back };
        half.add(row)?;
    }
    front.merge(&back)?;
    let same = front.result()? == jam;
    println!("  two halves merged: the same: {same}");

    // with two judges it is Scott's pi, as the measure of a pair gives it
    let mut pair = ManyCodersFold::new(3, 2)?;
    for [a, b, _] in judged {
        pair.add_labels(&[a, b])?;
    }
    let firsts: Vec<usize> = judged.iter().map(|labels| labels[0]).collect();
    let seconds: Vec<usize> = judged.iter().map(|labels| labels[1]).collect();
    let scott = inter_coder(&firsts, &seconds, 3)?.scott_pi;
    let two = pair.result()?;
    println!("the first two judges: pi {}, Scott's pi {scott}", two.pi());
    // pi lies from -1/(3 - 1) to 1: least where every jar has the same row, 1 where every jar
    // is unanimous
    let same = many_coders(&[vec![2, 1, 0], vec![2, 1, 0]], 3)?;
    println!("every jar 2 gold, 1 silver: pi {}", same.pi());
    let unanimous = many_coders(&[vec![3, 0, 0], vec![0, 0, 3]], 3)?;
    println!("every jar unanimous: pi {}", unanimous.pi());

    // the checker reads the table again with its own counts, and finds a value of another
    let checked = verify_many_coders(&table, 3, &jam)?;
    println!("the value: {}", verdict(&checked));
    let later = many_coders(&table[1..], 3)?;
    let found = verify_many_coders(&table, 3, &later)?;
    println!("the value of the last seven jars: {}", verdict(&found));

    // refused: a jar only two judges graded, never filled in, and a table whose every
    // judgement is one grade, where pi is 0/0
    let gap = refusal(many_coders(&[vec![3, 0, 0], vec![1, 1, 0]], 3));
    println!("a jar with a gap: {gap}");
    let gold = refusal(many_coders(&[vec![3, 0, 0], vec![3, 0, 0]], 3));
    println!("all gold: {gold}");
    Ok(())
}
