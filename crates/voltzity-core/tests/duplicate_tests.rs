use std::fs::File;
use std::io::Write;
use tempfile::tempdir;
use voltzity_core::storage::duplicates::scan_duplicates;

#[test]
fn test_two_stage_duplicate_detection() {
    let dir = tempdir().expect("Failed to create tempdir");
    let root = dir.path();

    // Create identical files (exact duplicates)
    let content_a = b"This is a shared duplicate file content for Voltzity test suite testing.";
    let file1 = root.join("file1.bin");
    let file2 = root.join("file2.bin");
    let file3 = root.join("file3.bin");

    File::create(&file1).unwrap().write_all(content_a).unwrap();
    File::create(&file2).unwrap().write_all(content_a).unwrap();
    File::create(&file3).unwrap().write_all(content_a).unwrap();

    // Create a unique file of same size
    let content_b = b"This is a totally unique content but having identical byte length strictly";
    let file_diff = root.join("file_diff.bin");
    File::create(&file_diff).unwrap().write_all(content_b).unwrap();

    // Create another smaller unique file
    let file_small = root.join("small.bin");
    File::create(&file_small).unwrap().write_all(b"small").unwrap();

    // Scan with min size 10 bytes
    let dupes = scan_duplicates(root, 10).expect("Scan failed");

    // Exactly 1 duplicate group with 3 files total (1 original + 2 duplicates)
    assert_eq!(dupes.len(), 1);
    let group = &dupes[0];
    assert_eq!(group.file_size_bytes, content_a.len() as u64);
    assert_eq!(group.duplicates.len(), 2);
    assert_eq!(group.recoverable_bytes, (content_a.len() as u64) * 2);
}
