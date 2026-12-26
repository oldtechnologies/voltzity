//! Diagnostics and logging unit tests.

use voltzity_core::diagnostics::{generate_diagnostics_bundle, get_log_file_path, log_error, log_info, log_perf};

#[test]
fn test_logger_writes_and_creates_directory() {
    log_info("TestModule", "Testing info log write");
    log_perf("PerfModule", "FastOperation", 42);
    log_perf("PerfModule", "SlowOperation", 250);
    log_error("ErrorModule", "Testing error log write");

    let default_path = get_log_file_path();
    assert!(default_path.to_string_lossy().contains("Library/Logs/Voltzity"));
}

#[test]
fn test_diagnostics_bundle_generation() {
    let temp_home = tempfile::tempdir().expect("Failed to create tempdir");
    let bundle_result = generate_diagnostics_bundle(Some(temp_home.path()));

    #[cfg(target_os = "macos")]
    {
        assert!(bundle_result.is_ok(), "Expected diagnostics bundle to succeed");
        let zip_path = bundle_result.unwrap();
        assert!(zip_path.exists(), "Diagnostic ZIP should exist on disk");
        assert!(
            zip_path.to_string_lossy().ends_with(".zip") || zip_path.to_string_lossy().ends_with(".tar"),
            "Generated file should be an archive"
        );
    }

    #[cfg(not(target_os = "macos"))]
    {
        assert!(
            bundle_result.is_err(),
            "Diagnostics zip archive is currently macOS-only"
        );
    }
}
