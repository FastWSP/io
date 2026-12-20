use fastwsp::ground::net::decide;
use fastwsp::make::data::{from_rule, Points};
use fastwsp::make::fault::{is_invisible, plant, Fault};

fn main() -> Result<(), fastwsp::Error> {
    let d7 = from_rule("D7", None)?;
    let healthy = &d7.reference;
    let Points::Classes(points) = &d7.points else {
        unreachable!("D7 has classes")
    };
    let faults = [
        Fault::HotUnit { unit: 1 },
        Fault::OutputBias { row: 1 },
        Fault::SwappedOutputs { rows: (1, 2) },
        Fault::MirroredInputs { columns: (0, 1) },
    ];
    for fault in faults {
        let faulty = plant(healthy, fault)?;
        let right = points
            .iter()
            .filter(|(x, y)| decide(&faulty, x).ok() == Some(*y))
            .count();
        let invisible = is_invisible(&faulty, healthy);
        println!(
            "{}: invisible {invisible}, right on {right} of {}",
            fault.kind(),
            points.len()
        );
    }
    println!(
        "healthy against itself: invisible {}",
        is_invisible(healthy, healthy)
    );
    Ok(())
}
