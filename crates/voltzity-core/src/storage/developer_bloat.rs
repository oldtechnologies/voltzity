//! Developer environment bloat cleaner.
//!
//! Locates stale dependencies and build artifacts including `node_modules`,
//! Rust `target/`, Xcode `DerivedData`, Gradle caches, and Python virtualenvs
//! that have not been modified or accessed within a configurable threshold.

use crate::error::VoltzResult;
use chrono::{DateTime, Duration, Utc};
use serde::{Deserialize, Serialize};
use std::fs;
use std::path::{Path, PathBuf};
use std::time::SystemTime;
use walkdir::WalkDir;

/// Bloat categorization category.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub enum BloatCategory {
    /// Node.js node_modules folder.
    NodeModules,
    /// Rust Cargo target directory.
    RustTarget,
    /// Apple Xcode DerivedData folder.
    XcodeDerivedData,
    /// Gradle or Android build directory.
    GradleBuild,
    /// Python virtual environment or cache (__pycache__, .venv).
    PythonArtifact,
    /// Docker or generic container build cache.
    ContainerCache,
}

/// Discovered developer bloat entry.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct BloatItem {
    /// Categorization tag.
    pub category: BloatCategory,
    /// Absolute directory path.
    pub path: PathBuf,
    /// Total occupied size in bytes.
    pub size_bytes: u64,
    /// Last modified timestamp.
    pub last_modified: DateTime<Utc>,
    /// Age in days since last modification.
    pub age_days: u32,
}

/// Identifies if a directory entry matches a developer bloat pattern.
///
/// @param dir_name Name of the directory.
/// @param parent_path Parent directory path.
/// @return Optional [`BloatCategory`] if matched.
fn match_bloat_category(dir_name: &str, parent_path: &Path) -> Option<BloatCategory> {
    match dir_name {
        "node_modules" => {
            if parent_path.join("package.json").exists() {
                Some(BloatCategory::NodeModules)
            } else {
                None
            }
        }
        "target" => {
            if parent_path.join("Cargo.toml").exists() {
                Some(BloatCategory::RustTarget)
            } else {
                None
            }
        }
        "DerivedData" => Some(BloatCategory::XcodeDerivedData),
        ".gradle" | "build" => {
            if parent_path.join("build.gradle").exists()
                || parent_path.join("build.gradle.kts").exists()
                || parent_path.join("settings.gradle").exists()
            {
                Some(BloatCategory::GradleBuild)
            } else {
                None
            }
        }
        "__pycache__" | ".pytest_cache" | ".venv" => Some(BloatCategory::PythonArtifact),
        _ => None,
    }
}

/// Computes the age in days and latest modification time of a path.
///
/// @param path Target path.
/// @return Tuple of (last_modified DateTime, age_days u32).
fn get_path_age(path: &Path) -> (DateTime<Utc>, u32) {
    let now = Utc::now();
    let mod_time: DateTime<Utc> = fs::metadata(path)
        .and_then(|m| m.modified())
        .map(|t: SystemTime| DateTime::<Utc>::from(t))
        .unwrap_or(now);

    let duration: Duration = now.signed_duration_since(mod_time);
    let age_days: u32 = duration.num_days().max(0) as u32;

    (mod_time, age_days)
}

/// Scans a workspace or development directory for stale developer bloat.
///
/// @param root_path Directory to scan (e.g., user home or projects directory).
/// @param min_age_days Minimum days since last modification to qualify (e.g., 14 days).
/// @return Vector of [`BloatItem`] sorted by size descending.
pub fn scan_developer_bloat<P: AsRef<Path>>(
    root_path: P,
    min_age_days: u32,
) -> VoltzResult<Vec<BloatItem>> {
    let mut items: Vec<BloatItem> = Vec::new();
    let mut it = WalkDir::new(root_path.as_ref())
        .min_depth(1)
        .max_depth(5)
        .into_iter();

    while let Some(entry_res) = it.next() {
        let entry = match entry_res {
            Ok(e) => e,
            Err(_) => continue,
        };

        if entry.file_type().is_dir() {
            let file_name = entry.file_name().to_string_lossy();
            let parent = entry.path().parent().unwrap_or_else(|| Path::new(""));

            if let Some(category) = match_bloat_category(&file_name, parent) {
                let (last_modified, age_days) = get_path_age(entry.path());

                if age_days >= min_age_days {
                    let size_bytes = crate::storage::trash::calculate_path_size(entry.path());
                    items.push(BloatItem {
                        category,
                        path: entry.path().to_path_buf(),
                        size_bytes,
                        last_modified,
                        age_days,
                    });
                }

                // Skip traversing inside matched bloat folders
                it.skip_current_dir();
            }
        }
    }

    items.sort_by_key(|a| std::cmp::Reverse(a.size_bytes));
    Ok(items)
}
