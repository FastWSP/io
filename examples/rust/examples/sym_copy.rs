use fastwsp::ground::seed::Seed;
use fastwsp::law::count::edit_size;
use fastwsp::law::sym::{canonical, symmetric_copy};
use fastwsp::law::table::same_function;
use fastwsp::make::data::from_rule;

fn main() {
    let d5 = from_rule("D5", None).unwrap();
    let copy = symmetric_copy(&d5.reference, Seed(20261204)).unwrap();
    let moved = edit_size(&d5.reference, &copy).unwrap();
    println!("moved {moved} of {}", copy.weights().len());
    let same = same_function(&d5.reference, &copy, &d5.domain).unwrap();
    println!("same function {same}");
    let same = canonical(&copy).unwrap() == canonical(&d5.reference).unwrap();
    println!("same canonical form {same}");
}
