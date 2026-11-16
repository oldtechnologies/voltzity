//! System, application junk, and browser disk cache cleaner.
//!
//! Identifies recoverable cache directories, crash dumps, and stale log files
//! across macOS, Linux, and Windows platforms.

use crate::error::VoltzResult;
use serde::{Deserialize, Serialize};
use std::path::{Path, PathBuf};
use walkdir::WalkDir;

/// Categorization of junk artifacts.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub enum JunkType {
    /// Operating system temp files and cache.
    SystemCache,
    /// Application crash reports and diagnostic dumps.
    CrashReports,
    /// System and user log files.
    AppLogs,
    /// Browser web page and media disk caches.
    BrowserDiskCache,
}

/// Itemized junk artifact ready for cleanup preview.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct JunkItem {
    /// Category of the junk item.
    pub junk_type: JunkType,
    /// User-friendly label (e.g., "Google Chrome Cache", "macOS Diagnostic Reports").
    pub title: String,
    /// Absolute directory or file path.
    pub path: PathBuf,
    /// Total recoverable size in bytes.
    pub size_bytes: u64,
}

/// Discovers standard system and browser junk directories.
///
/// @param home_dir Optional override for user home directory (useful for testing).
/// @return Vector of [`JunkItem`] with calculated sizes.
pub fn scan_junk(home_dir: Option<&Path>) -> VoltzResult<Vec<JunkItem>> {
    let home_buf: PathBuf = match home_dir {
        Some(p) => p.to_path_buf(),
        None => std::env::var_os("HOME")
            .map(PathBuf::from)
            .or_else(|| std::env::var_os("USERPROFILE").map(PathBuf::from))
            .unwrap_or_else(|| PathBuf::from("/")),
    };

    let mut items: Vec<JunkItem> = Vec::new();

    // Standard platform junk locations
    let candidates: Vec<(JunkType, &str, PathBuf)> = vec![
        // macOS Caches & Logs
        (
            JunkType::SystemCache,
            "User Application Caches",
            home_buf.join("Library/Caches"),
        ),
        (
            JunkType::CrashReports,
            "Diagnostic Crash Reports",
            home_buf.join("Library/Logs/DiagnosticReports"),
        ),
        (
            JunkType::AppLogs,
            "User Application Logs",
            home_buf.join("Library/Logs"),
        ),
        // Chrome Disk Cache
        (
            JunkType::BrowserDiskCache,
            "Google Chrome Cache",
            home_buf.join("Library/Caches/Google/Chrome/Default/Cache"),
        ),
        // Brave Disk Cache
        (
            JunkType::BrowserDiskCache,
            "Brave Browser Cache",
            home_buf.join("Library/Caches/BraveSoftware/Brave-Browser/Default/Cache"),
        ),
        // Linux standard caches
        (
            JunkType::SystemCache,
            "XDG User Cache",
            home_buf.join(".cache"),
        ),
        // Windows Local AppData Temp
        (
            JunkType::SystemCache,
            "Windows Temp Cache",
            home_buf.join("AppData/Local/Temp"),
        ),
    ];

    for (junk_type, title, path) in candidates {
        if path.exists() {
            let size_bytes = crate::storage::trash::calculate_path_size(&path);
            if size_bytes > 0 {
                items.push(JunkItem {
                    junk_type,
                    title: title.to_string(),
                    path,
                    size_bytes,
                });
            }
        }
    }

    items.sort_by_key(|a| std::cmp::Reverse(a.size_bytes));
    Ok(items)
}

/// Collects loose log files (.log) under a directory.
///
/// @param search_dir Target directory.
/// @return Vector of [`JunkItem`] for individual log files.
pub fn scan_log_files<P: AsRef<Path>>(search_dir: P) -> VoltzResult<Vec<JunkItem>> {
    let mut items: Vec<JunkItem> = Vec::new();

    for entry in WalkDir::new(search_dir.as_ref())
        .max_depth(3)
        .into_iter()
        .filter_map(|e| e.ok())
    {
        if entry.file_type().is_file() {
            if let Some(ext) = entry.path().extension() {
                if ext == "log" {
                    let size = entry.metadata().map(|m| m.len()).unwrap_or(0);
                    if size > 0 {
                        items.push(JunkItem {
                            junk_type: JunkType::AppLogs,
                            title: entry.file_name().to_string_lossy().to_string(),
                            path: entry.path().to_path_buf(),
                            size_bytes: size,
                        });
                    }
                }
            }
        }
    }

    Ok(items)
}
