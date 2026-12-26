use fastwsp::measure::stat::segment_probes;

fn main() -> Result<(), fastwsp::Error> {
    // Ten sentences; the reference has one boundary, after sentence 4; a probe of 4 sentences
    let cases: [(&str, &[usize]); 3] = [
        ("two boundaries around it", &[3, 5]),
        ("one, a sentence late", &[5]),
        ("none", &[]),
    ];
    for (name, hypothesis) in cases {
        let p = segment_probes(10, &[4], hypothesis, 4)?;
        println!(
            "{name}: Pk {} ({} of {}), WindowDiff {} ({} of {})",
            p.pk, p.pk_penalties, p.probes, p.window_diff, p.window_diff_penalties, p.probes
        );
    }

    // Pk misses a probe that covers two boundaries where the reference has one;
    // WindowDiff counts them. Either may be the reference: the counts are the same both ways
    let a = segment_probes(10, &[4], &[3, 5], 4)?;
    let b = segment_probes(10, &[3, 5], &[4], 4)?;
    let same = a.pk == b.pk && a.window_diff == b.window_diff;
    println!(
        "the two swapped: Pk {}, WindowDiff {}, {}",
        b.pk,
        b.window_diff,
        if same { "the same" } else { "not the same" }
    );
    Ok(())
}
