//! Safe file deletion via OS Trash / Recycle Bin with dry-run verification.

use crate::error::{VoltzError, VoltzResult};
use serde::{Deserialize, Serialize};
use std::path::{Path, PathBuf};

/// Detailed summary of a trash removal operation.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct TrashResult {
    /// List of paths processed.
    pub paths: Vec<PathBuf>,
    /// Total bytes moved to trash or calculated during dry-run.
    pub freed_bytes: u64,
    /// Whether this was a simulated dry-run.
    pub is_dry_run: bool,
}

/// Performs the platform-appropriate deletion or OS trash move for a single path.
fn delete_or_trash_path(p: &Path) -> VoltzResult<()> {
    #[cfg(not(any(target_os = "android", target_os = "ios")))]
    {
        trash::delete(p).map_err(|e| VoltzError::Trash {
            path: p.to_string_lossy().to_string(),
            reason: e.to_string(),
        })
    }
    #[cfg(any(target_os = "android", target_os = "ios"))]
    {
        if p.is_dir() {
            std::fs::remove_dir_all(p).map_err(|e| VoltzError::Trash {
                path: p.to_string_lossy().to_string(),
                reason: e.to_string(),
            })
        } else {
            std::fs::remove_file(p).map_err(|e| VoltzError::Trash {
                path: p.to_string_lossy().to_string(),
                reason: e.to_string(),
            })
        }
    }
}

/// Moves a file or directory to the operating system's Trash / Recycle Bin.
///
/// # Arguments
/// * `path` - Target path on filesystem.
/// * `dry_run` - If `true`, calculates freed bytes without deleting files.
///
/// # Returns
/// [`TrashResult`] containing size freed and confirmation.
pub fn safe_trash<P: AsRef<Path>>(path: P, dry_run: bool) -> VoltzResult<TrashResult> {
    let p: &Path = path.as_ref();
    if !p.exists() {
        return Err(VoltzError::Trash {
            path: p.to_string_lossy().to_string(),
            reason: "Target path does not exist".to_string(),
        });
    }

    let validated = crate::utils::validate_trash_path(p)?;
    let freed_bytes: u64 = calculate_path_size(&validated);

    if !dry_run {
        delete_or_trash_path(&validated)?;
    }

    Ok(TrashResult {
        paths: vec![validated],
        freed_bytes,
        is_dry_run: dry_run,
    })
}

/// Batch moves multiple files or directories to the OS Trash.
///
/// # Arguments
/// * `paths` - Slice of target paths.
/// * `dry_run` - If `true`, only previews the freed bytes without modifying disk.
///
/// # Returns
/// Combined [`TrashResult`].
pub fn safe_trash_batch<P: AsRef<Path>>(paths: &[P], dry_run: bool) -> VoltzResult<TrashResult> {
    let mut total_freed: u64 = 0;
    let mut processed_paths: Vec<PathBuf> = Vec::new();
    let mut last_error: Option<VoltzError> = None;

    for p in paths {
        let path_ref: &Path = p.as_ref();
        if path_ref.exists() {
            let validated = match crate::utils::validate_trash_path(path_ref) {
                Ok(v) => v,
                Err(err) => {
                    last_error = Some(err);
                    continue;
                }
            };
            let item_size = calculate_path_size(&validated);
            if !dry_run {
                if let Err(err) = delete_or_trash_path(&validated) {
                    last_error = Some(err);
                    continue;
                }
            }
            total_freed += item_size;
            processed_paths.push(validated);
        }
    }

    if processed_paths.is_empty() {
        if let Some(err) = last_error {
            return Err(err);
        }
    }

    Ok(TrashResult {
        paths: processed_paths,
        freed_bytes: total_freed,
        is_dry_run: dry_run,
    })
}

/// Recursively calculates total disk usage of a file or directory.
///
/// @param path Filesystem path.
/// @return Total bytes occupied.
pub fn calculate_path_size<P: AsRef<Path>>(path: P) -> u64 {
    let p: &Path = path.as_ref();
    if p.is_file() {
        return p.metadata().map(|m| m.len()).unwrap_or(0);
    }

    let mut size: u64 = 0;
    for entry in walkdir::WalkDir::new(p).max_depth(5).into_iter().filter_map(|e| e.ok()) {
        if entry.file_type().is_file() {
            size += entry.metadata().map(|m| m.len()).unwrap_or(0);
        }
    }
    size
}

/// Returns `(used_bytes, total_bytes)` for the primary `/` mount using `sysinfo::Disks`.
///
/// # Returns
/// Tuple of `(used_bytes, total_bytes)`, or `(0, 0)` if unavailable.
pub fn get_root_disk_usage_bytes() -> (u64, u64) {
    let disks = sysinfo::Disks::new_with_refreshed_list();
    let root_disk = disks
        .iter()
        .find(|d| d.mount_point() == Path::new("/"))
        .or_else(|| disks.first());

    match root_disk {
        Some(disk) => {
            let total = disk.total_space();
            let used = total.saturating_sub(disk.available_space());
            (used, total)
        }
        None => (0, 0),
    }
}

/// Returns the root disk usage percentage (0–100) using `sysinfo::Disks`.
///
/// # Returns
/// Integer percentage of used space on the primary `/` mount, or `0` if unavailable.
pub fn get_root_disk_usage_percent() -> u64 {
    let (used, total) = get_root_disk_usage_bytes();
    (used.saturating_mul(100)).checked_div(total).unwrap_or(0)
}
