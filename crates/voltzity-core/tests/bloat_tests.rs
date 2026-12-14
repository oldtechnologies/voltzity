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

#[test]
fn test_scan_detailed_junk_never_emits_root_caches_dir() {
    use voltzity_core::storage::scan_detailed_junk;

    let dir = tempdir().expect("Failed to create tempdir");
    let home = dir.path();
    let caches_root = home.join("Library/Caches");
    let app_cache = caches_root.join("com.example.testapp");
    let apple_cache = caches_root.join("com.apple.Safari");
    let logs_root = home.join("Library/Logs");
    let app_logs = logs_root.join("TestAppLogs");

    create_dir_all(&app_cache).unwrap();
    create_dir_all(&apple_cache).unwrap();
    create_dir_all(&app_logs).unwrap();

    // Write > 1 MB to app_cache & app_logs so they pass threshold
    let payload = vec![b'x'; 1_200_000];
    File::create(app_cache.join("cache.bin")).unwrap().write_all(&payload).unwrap();
    File::create(app_logs.join("app.log")).unwrap().write_all(&payload).unwrap();

    let results = scan_detailed_junk(Some(home)).expect("scan_detailed_junk failed");
    let paths: Vec<String> = results.iter().map(|r| r.path.clone()).collect();

    assert!(!paths.contains(&caches_root.to_string_lossy().to_string()));
    assert!(!paths.contains(&logs_root.to_string_lossy().to_string()));
    assert!(paths.contains(&app_cache.to_string_lossy().to_string()));
    assert!(paths.contains(&app_logs.to_string_lossy().to_string()));
}
