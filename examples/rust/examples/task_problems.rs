use fastwsp::ground::seed::Seed;
use fastwsp::host::task::{Reply, Task, Verdict};
use fastwsp::make::data::{from_rule, split, MINIMUM};
use fastwsp::make::fault::{plant, Fault};
use fastwsp::Error;

fn main() -> Result<(), Error> {
    let t = from_rule("D5", None)?;
    let faulty = plant(&t.reference, Fault::OutputBias { row: 0 })?;
    let task = Task::repair(&t, &faulty, 0, &split(&t, Seed(20261204), MINIMUM)?)?;
    println!("{} {}", task.kind().problem(), task.kind().name());
    for (name, value) in task.view()? {
        println!("{name}: {value}");
    }

    for answer in ["L3.b[0] = 1", "L3.b[0] += 1", "not an edit"] {
        match task.score(&Reply::Text(answer.into()))? {
            Verdict::Repair {
                recovery: Some(recovery),
                edit,
                full,
            } => {
                println!("{answer} -> recovery {recovery}, edit {edit}, full {full}")
            }
            Verdict::Refused(reasons) => println!("{answer} -> refused: {}", reasons.join(", ")),
            other => println!("{answer} -> {other:?}"),
        }
    }
    Ok(())
}
