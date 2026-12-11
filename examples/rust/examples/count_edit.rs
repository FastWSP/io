use fastwsp::law::count::{edit_share, edit_size, params};
use fastwsp::make::data::from_rule;
use fastwsp::make::fault::{plant, Fault};

fn main() {
    let healthy = from_rule("D5", None).unwrap().reference;
    let widths: Vec<u64> = healthy.widths().iter().map(|&w| w as u64).collect();
    let total = params(&widths).unwrap();
    let bias = plant(&healthy, Fault::OutputBias { row: 1 }).unwrap();
    let swap = plant(&healthy, Fault::SwappedOutputs { rows: (0, 1) }).unwrap();
    for (name, faulty) in [("output_bias", bias), ("swapped_outputs", swap)] {
        let changed = edit_size(&healthy, &faulty).unwrap();
        let share = edit_share(changed as u128, total).unwrap();
        println!("{name} changed {changed} share {share}");
    }
}
