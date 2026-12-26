use fastwsp::measure::stat::segment_probes;

fn main() -> Result<(), fastwsp::Error> {
    // 20 sentences in four topics of five:
    // the reference's boundaries fall after sentences 4, 9 and 14
    let reference = [4, 9, 14];
    // the probe, about half a segment:
    // the sources take 20 / (2 · 4) = 2.5 and give no rounding
    let k = 3;
    let cases: [(&str, &[usize]); 4] = [
        ("the same", &[4, 9, 14]),
        ("one boundary a sentence late", &[4, 10, 14]),
        ("one boundary missed", &[4, 14]),
        ("one boundary too many", &[4, 9, 11, 14]),
    ];
    for (name, hypothesis) in cases {
        let p = segment_probes(20, &reference, hypothesis, k)?;
        println!(
            "{name}: {} of {} probes penalised, Pk = {}",
            p.pk_penalties, p.probes, p.pk
        );
    }
    Ok(())
}
