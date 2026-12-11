use fastwsp::law::count::params;
use fastwsp::make::data::from_rule;

fn main() {
    println!("500-32-32-5 params {}", params(&[500, 32, 32, 5]).unwrap());
    let d5 = from_rule("D5", None).unwrap().reference;
    let widths: Vec<u64> = d5.widths().iter().map(|&w| w as u64).collect();
    let (count, weights) = (params(&widths).unwrap(), d5.weights().len());
    println!("D5 widths {widths:?} params {count} weights {weights}");
}
