use std::fs::{create_dir_all, File};
use std::io::Write;
use tempfile::tempdir;
use voltzity_core::storage::developer_bloat::{scan_developer_bloat, BloatCategory};

#[test]
fn test_developer_bloat_scanner() {
    let dir = tempdir().expect("Failed to create tempdir");
    let root = dir.path();

    // Setup fake Node project
    let node_proj = root.join("my-node-project");
    create_dir_all(node_proj.join("node_modules/lodash")).unwrap();
    File::create(node_proj.join("package.json"))
        .unwrap()
        .write_all(b"{}")
        .unwrap();
    File::create(node_proj.join("node_modules/lodash/index.js"))
        .unwrap()
        .write_all(b"console.log('hi');")
        .unwrap();

    // Setup fake Rust project
    let rust_proj = root.join("my-rust-project");
    create_dir_all(rust_proj.join("target/debug")).unwrap();
    File::create(rust_proj.join("Cargo.toml"))
        .unwrap()
        .write_all(b"[package]\nname=\"foo\"")
        .unwrap();
    File::create(rust_proj.join("target/debug/foo"))
        .unwrap()
        .write_all(b"dummy binary")
        .unwrap();

    // Scan with min_age 0 days
    let bloat = scan_developer_bloat(root, 0).expect("Failed to scan bloat");

    assert!(bloat.iter().any(|b| b.category == BloatCategory::NodeModules));
    assert!(bloat.iter().any(|b| b.category == BloatCategory::RustTarget));
}
