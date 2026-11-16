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

/// Moves a file or directory to the operating system's Trash / Recycle Bin.
///
/// @param path Target path on filesystem.
/// @param dry_run If true, calculates freed bytes without deleting files.
/// @return [`TrashResult`] containing size freed and confirmation.
pub fn safe_trash<P: AsRef<Path>>(path: P, dry_run: bool) -> VoltzResult<TrashResult> {
    let p: &Path = path.as_ref();
    if !p.exists() {
        return Err(VoltzError::Trash {
            path: p.to_string_lossy().to_string(),
            reason: "Target path does not exist".to_string(),
        });
    }

    let freed_bytes: u64 = calculate_path_size(p);

    if !dry_run {
        #[cfg(not(any(target_os = "android", target_os = "ios")))]
        {
            trash::delete(p).map_err(|e| VoltzError::Trash {
                path: p.to_string_lossy().to_string(),
                reason: e.to_string(),
            })?;
        }
        #[cfg(any(target_os = "android", target_os = "ios"))]
        {
            if p.is_dir() {
                std::fs::remove_dir_all(p).map_err(|e| VoltzError::Trash {
                    path: p.to_string_lossy().to_string(),
                    reason: e.to_string(),
                })?;
            } else {
                std::fs::remove_file(p).map_err(|e| VoltzError::Trash {
                    path: p.to_string_lossy().to_string(),
                    reason: e.to_string(),
                })?;
            }
        }
    }

    Ok(TrashResult {
        paths: vec![p.to_path_buf()],
        freed_bytes,
        is_dry_run: dry_run,
    })
}

/// Batch moves multiple files or directories to the OS Trash.
///
/// @param paths Slice of target paths.
/// @param dry_run If true, only previews the freed bytes without modifying disk.
/// @return Combined [`TrashResult`].
pub fn safe_trash_batch<P: AsRef<Path>>(paths: &[P], dry_run: bool) -> VoltzResult<TrashResult> {
    let mut total_freed: u64 = 0;
    let mut processed_paths: Vec<PathBuf> = Vec::new();

    for p in paths {
        let path_ref: &Path = p.as_ref();
        if path_ref.exists() {
            total_freed += calculate_path_size(path_ref);
            processed_paths.push(path_ref.to_path_buf());
            if !dry_run {
                #[cfg(not(any(target_os = "android", target_os = "ios")))]
                {
                    trash::delete(path_ref).map_err(|e| VoltzError::Trash {
                        path: path_ref.to_string_lossy().to_string(),
                        reason: e.to_string(),
                    })?;
                }
                #[cfg(any(target_os = "android", target_os = "ios"))]
                {
                    if path_ref.is_dir() {
                        std::fs::remove_dir_all(path_ref).map_err(|e| VoltzError::Trash {
                            path: path_ref.to_string_lossy().to_string(),
                            reason: e.to_string(),
                        })?;
                    } else {
                        std::fs::remove_file(path_ref).map_err(|e| VoltzError::Trash {
                            path: path_ref.to_string_lossy().to_string(),
                            reason: e.to_string(),
                        })?;
                    }
                }
            }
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
