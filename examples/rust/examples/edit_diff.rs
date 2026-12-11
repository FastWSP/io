use fastwsp::ground::edit::{apply, diff};
use fastwsp::make::data::from_rule;
use fastwsp::make::fault::{plant, Fault};

fn main() {
    let healthy = from_rule("D5", None).unwrap().reference;
    let faulty = plant(&healthy, Fault::OutputBias { row: 1 }).unwrap();
    println!("fault: {}", diff(&healthy, &faulty).unwrap());
    let repair = diff(&faulty, &healthy).unwrap();
    println!("repair: {repair}");
    let repaired = apply(&faulty, &repair).unwrap() == healthy;
    println!("statements {} repaired {repaired}", repair.len());
}
