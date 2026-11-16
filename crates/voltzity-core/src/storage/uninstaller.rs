//! Smart Application Uninstaller and leftover junk analyzer.
//!
//! Scans installed applications and locates all associated configuration,
//! preferences, application support folders, and caches for a clean uninstall.

use crate::error::VoltzResult;
use serde::{Deserialize, Serialize};
use std::fs;
use std::path::{Path, PathBuf};

/// Associated application component or leftover data folder.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct AppAssociatedItem {
    /// Friendly description (e.g. "Preferences", "Application Support", "Cache").
    pub description: String,
    /// Absolute path to the file or directory.
    pub path: PathBuf,
    /// Size in bytes.
    pub size_bytes: u64,
}

/// An installed application bundle with its discovered leftover data items.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct InstalledAppPackage {
    /// Display name of the application.
    pub name: String,
    /// Path to the main application bundle or executable.
    pub app_path: PathBuf,
    /// Size of the main application bundle in bytes.
    pub app_size_bytes: u64,
    /// Discovered auxiliary preferences and data directories.
    pub associated_items: Vec<AppAssociatedItem>,
    /// Total aggregate size (app bundle + all associated items) in bytes.
    pub total_size_bytes: u64,
}

/// Discovers installed applications and locates associated support folders.
///
/// @param app_dirs Slice of application directories to scan (e.g., `/Applications`, `~/Applications`).
/// @param home_dir Optional override for user home directory.
/// @return Vector of [`InstalledAppPackage`] sorted by total size descending.
pub fn scan_installed_apps(
    app_dirs: &[PathBuf],
    home_dir: Option<&Path>,
) -> VoltzResult<Vec<InstalledAppPackage>> {
    let home: PathBuf = match home_dir {
        Some(p) => p.to_path_buf(),
        None => std::env::var_os("HOME")
            .map(PathBuf::from)
            .or_else(|| std::env::var_os("USERPROFILE").map(PathBuf::from))
            .unwrap_or_else(|| PathBuf::from("/")),
    };

    let mut apps: Vec<InstalledAppPackage> = Vec::new();

    for dir in app_dirs {
        if !dir.exists() {
            continue;
        }

        if let Ok(entries) = fs::read_dir(dir) {
            for entry in entries.filter_map(|e| e.ok()) {
                let path = entry.path();
                let file_name = path.file_name().unwrap_or_default().to_string_lossy();

                // On macOS, apps are .app bundles; on Linux/Windows directories or executables
                let is_app = path.is_dir() && (file_name.ends_with(".app") || dir.to_string_lossy().contains("Applications"));
                if is_app {
                    let clean_name = file_name.replace(".app", "").to_string();
                    let app_size_bytes = calculate_fast_dir_size(&path, 3);

                    let mut associated: Vec<AppAssociatedItem> = Vec::new();

                    // Check standard support locations
                    let support_candidates = vec![
                        ("Application Support", home.join("Library/Application Support").join(&clean_name)),
                        ("Application Caches", home.join("Library/Caches").join(&clean_name)),
                        ("Application Logs", home.join("Library/Logs").join(&clean_name)),
                        ("Linux Config", home.join(".config").join(&clean_name)),
                        ("Windows AppData", home.join("AppData/Roaming").join(&clean_name)),
                    ];

                    for (desc, cand_path) in support_candidates {
                        if cand_path.exists() {
                            let size = calculate_fast_dir_size(&cand_path, 2);
                            if size > 0 {
                                associated.push(AppAssociatedItem {
                                    description: desc.to_string(),
                                    path: cand_path,
                                    size_bytes: size,
                                });
                            }
                        }
                    }

                    let assoc_total: u64 = associated.iter().map(|item| item.size_bytes).sum();
                    let total_size_bytes = app_size_bytes + assoc_total;

                    apps.push(InstalledAppPackage {
                        name: clean_name,
                        app_path: path,
                        app_size_bytes,
                        associated_items: associated,
                        total_size_bytes,
                    });
                }
            }
        }
    }

    apps.sort_by_key(|a| std::cmp::Reverse(a.total_size_bytes));
    Ok(apps)
}

/// Swiftly estimates directory size up to a specified tree depth without locking disk I/O.
///
/// @param path Target directory path.
/// @param max_depth Maximum recursion depth.
/// @return Accumulated bytes.
pub fn calculate_fast_dir_size(path: &Path, max_depth: usize) -> u64 {
    if path.is_file() {
        return path.metadata().map(|m| m.len()).unwrap_or(0);
    }

    let mut total: u64 = 0;
    let mut file_count: usize = 0;

    for entry in walkdir::WalkDir::new(path)
        .max_depth(max_depth)
        .into_iter()
        .filter_map(|e| e.ok())
    {
        if entry.file_type().is_file() {
            total += entry.metadata().map(|m| m.len()).unwrap_or(0);
            file_count += 1;
            // Guard limit to prevent hanging on massive directory nests
            if file_count > 1000 {
                break;
            }
        }
    }
    total
}
