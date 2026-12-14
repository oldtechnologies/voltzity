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

/// Detailed junk folder representation used by the Storage Cleaner UI.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct DetailedJunkFolder {
    /// Unique category/folder identifier.
    pub id: String,
    /// Human-readable folder title.
    pub title: String,
    /// Category label (e.g., `"Browser Cache"`, `"Developer Artifacts"`).
    pub category: String,
    /// Absolute filesystem path string.
    pub path: String,
    /// Total calculated size in bytes.
    pub size_bytes: u64,
    /// Safety classification (`"Safe"`, `"Caution"`, etc.).
    pub safety: String,
    /// Short description of what the folder contains.
    pub description: String,
}

/// Discovers standard system and browser junk directories without double-counting overlapping subtrees.
///
/// # Arguments
/// * `home_dir` - Optional override for user home directory (useful for testing).
///
/// # Returns
/// Vector of [`JunkItem`] with calculated sizes sorted descending.
pub fn scan_junk(home_dir: Option<&Path>) -> VoltzResult<Vec<JunkItem>> {
    let home_buf: PathBuf = match home_dir {
        Some(p) => p.to_path_buf(),
        None => crate::utils::resolve_home_dir()?,
    };

    // Scan specific child directories first so parent directories can subtract already-counted sizes.
    let chrome_cache = home_buf.join("Library/Caches/Google/Chrome/Default/Cache");
    let brave_cache = home_buf.join("Library/Caches/BraveSoftware/Brave-Browser/Default/Cache");
    let diag_reports = home_buf.join("Library/Logs/DiagnosticReports");

    let mut items: Vec<JunkItem> = Vec::new();
    let mut accounted_cache_bytes: u64 = 0;
    let mut accounted_log_bytes: u64 = 0;

    for (junk_type, title, path, is_cache_child) in [
        (JunkType::BrowserDiskCache, "Google Chrome Cache", chrome_cache, true),
        (JunkType::BrowserDiskCache, "Brave Browser Cache", brave_cache, true),
        (JunkType::CrashReports, "Diagnostic Crash Reports", diag_reports, false),
    ] {
        if path.exists() {
            let size_bytes = crate::storage::trash::calculate_path_size(&path);
            if size_bytes > 0 {
                if is_cache_child {
                    accounted_cache_bytes = accounted_cache_bytes.saturating_add(size_bytes);
                } else {
                    accounted_log_bytes = accounted_log_bytes.saturating_add(size_bytes);
                }
                items.push(JunkItem {
                    junk_type,
                    title: title.to_string(),
                    path,
                    size_bytes,
                });
            }
        }
    }

    let parent_candidates: Vec<(JunkType, &str, PathBuf, u64)> = vec![
        (JunkType::SystemCache, "User Application Caches", home_buf.join("Library/Caches"), accounted_cache_bytes),
        (JunkType::AppLogs, "User Application Logs", home_buf.join("Library/Logs"), accounted_log_bytes),
        (JunkType::SystemCache, "XDG User Cache", home_buf.join(".cache"), 0),
        (JunkType::SystemCache, "Windows Temp Cache", home_buf.join("AppData/Local/Temp"), 0),
    ];

    for (junk_type, title, path, subtracted) in parent_candidates {
        if path.exists() {
            let raw_size = crate::storage::trash::calculate_path_size(&path);
            let size_bytes = raw_size.saturating_sub(subtracted);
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

/// Scans standard macOS/user junk locations and returns categorized [`DetailedJunkFolder`] entries.
///
/// # Arguments
/// * `home_dir` - Optional override for user home directory.
///
/// # Returns
/// Vector of non-empty [`DetailedJunkFolder`] items sorted by size descending.
pub fn scan_detailed_junk(home_dir: Option<&Path>) -> VoltzResult<Vec<DetailedJunkFolder>> {
    let home = match home_dir {
        Some(p) => p.to_path_buf(),
        None => crate::utils::resolve_home_dir()?,
    };

    let targets: Vec<(&str, &str, PathBuf, &str, &str)> = vec![
        ("Google Chrome Cache", "Browser Cache", home.join("Library/Caches/Google/Chrome/Default/Cache"), "Safe", "Temporary browser media, web scripts, and cached assets"),
        ("Safari WebKit Cache", "Browser Cache", home.join("Library/Caches/com.apple.Safari"), "Safe", "Safari browser cache and preloaded webpage snapshots"),
        ("Brave Browser Cache", "Browser Cache", home.join("Library/Caches/BraveSoftware/Brave-Browser/Default/Cache"), "Safe", "Brave browser disk cache and offline storage"),
        ("Arc Browser Cache", "Browser Cache", home.join("Library/Caches/company.thebrowser.Browser"), "Safe", "Arc browser cached assets and workspace media"),
        ("Firefox Disk Cache", "Browser Cache", home.join("Library/Caches/Firefox/Profiles"), "Safe", "Firefox browser profile cache and compiled scripts"),
        ("Xcode DerivedData", "Developer Artifacts", home.join("Library/Developer/Xcode/DerivedData"), "Safe", "Intermediate build artifacts, index databases, and symbols"),
        ("Cargo Package Cache", "Developer Artifacts", home.join(".cargo/registry/cache"), "Safe", "Downloaded Rust crate tarballs (redownloaded automatically)"),
        ("npm Package Cache", "Developer Artifacts", home.join(".npm/_cacache"), "Safe", "Cached Node.js package archives"),
        ("pnpm Store Cache", "Developer Artifacts", home.join("Library/pnpm/store"), "Caution", "Shared pnpm content-addressable package store"),
        ("Diagnostic Crash Reports", "System Logs", home.join("Library/Logs/DiagnosticReports"), "Safe", "Historical application crash logs and diagnostics"),
    ];

    let mut seen_paths = std::collections::HashSet::new();
    let mut results = Vec::new();
    for (title, category, path_buf, safety, desc) in targets {
        if path_buf.exists() {
            let size = crate::storage::trash::calculate_path_size(&path_buf);
            if size > 0 {
                seen_paths.insert(path_buf.clone());
                results.push(DetailedJunkFolder {
                    id: title.to_lowercase().replace(' ', "_"),
                    title: title.to_string(),
                    category: category.to_string(),
                    path: path_buf.to_string_lossy().to_string(),
                    size_bytes: size,
                    safety: safety.to_string(),
                    description: desc.to_string(),
                });
            }
        }
    }

    // Enumerate individual app cache & log subdirectories inside ~/Library/Caches and ~/Library/Logs
    // instead of returning the protected parent root directories themselves.
    let parent_dirs = [
        ("System Cache", home.join("Library/Caches"), "Application temporary cache directory"),
        ("System Logs", home.join("Library/Logs"), "Application runtime and diagnostic logs"),
    ];
    for (category, parent_dir, desc) in parent_dirs {
        if let Ok(entries) = std::fs::read_dir(&parent_dir) {
            for entry in entries.flatten() {
                let child_path = entry.path();
                if seen_paths.contains(&child_path) {
                    continue;
                }
                let name = entry.file_name().to_string_lossy().to_string();
                // Skip protected Apple/system/Voltzity internal directories
                if name.starts_with('.')
                    || name.starts_with("com.apple.")
                    || name.eq_ignore_ascii_case("CloudKit")
                    || name.eq_ignore_ascii_case("Voltzity")
                {
                    continue;
                }
                let size = crate::storage::trash::calculate_path_size(&child_path);
                if size >= 1_048_576 {
                    // Only surface entries >= 1 MB to keep list focused and fast
                    seen_paths.insert(child_path.clone());
                    let safe_id = format!(
                        "{}_{}",
                        category.to_lowercase().replace(' ', "_"),
                        name.to_lowercase().replace([' ', '.'], "_")
                    );
                    results.push(DetailedJunkFolder {
                        id: safe_id,
                        title: name,
                        category: category.to_string(),
                        path: child_path.to_string_lossy().to_string(),
                        size_bytes: size,
                        safety: "Safe".to_string(),
                        description: desc.to_string(),
                    });
                }
            }
        }
    }

    results.sort_by_key(|a| std::cmp::Reverse(a.size_bytes));
    Ok(results)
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
