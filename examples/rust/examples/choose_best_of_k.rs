use fastwsp::ground::gate::Candidate;
use fastwsp::ground::net::Mode;
use fastwsp::ground::seed::Seed;
use fastwsp::make::data::{from_rule, split, MINIMUM};
use fastwsp::make::fault::{plant, Fault};
use fastwsp::measure::oracle::{Budget, Host};
use fastwsp::search::choose::pick;
use fastwsp::Error;

fn main() -> Result<(), Error> {
    let t = from_rule("D5", None)?;
    let parts = split(&t, Seed(20261204), MINIMUM)?;
    let host = Host::new(&t, parts, Budget(0), None, Mode::Exact, None, None)?;
    let mut candidates = vec![
        Candidate::read("not a network"),
        Candidate::read("arch 3-6-3-3 relu relu linear"),
        Candidate::from(&plant(&t.reference, Fault::HotUnit { unit: 3 })?),
        Candidate::from(&plant(&t.reference, Fault::OutputBias { row: 0 })?),
    ];
    let kept = |c: &[Candidate]| -> Result<String, Error> {
        Ok(pick(&host, c)?.map_or("None".into(), |i| i.to_string()))
    };
    println!("kept {}", kept(&candidates)?);
    candidates.push(Candidate::from(&t.reference));
    println!("kept {}", kept(&candidates)?);
    println!("kept {}", kept(&candidates[..1])?);
    println!("calls {}", host.calls());
    Ok(())
}
