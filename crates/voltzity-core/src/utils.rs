//! Shared utility helpers for path validation, environment resolution, and lock handling.

use crate::error::{VoltzError, VoltzResult};
use std::path::{Component, Path, PathBuf};
use std::sync::PoisonError;

/// System root prefixes that must never be targeted by user-initiated destructive or scan commands.
const PROTECTED_SYSTEM_ROOTS: &[&str] = &[
    "/System",
    "/Library",
    "/usr",
    "/bin",
    "/sbin",
    "/etc",
    "/private/etc",
    "/dev",
    "/proc",
    "/sys",
    "/opt",
    "/boot",
    "/lib",
    "/lib64",
    "/root",
    "C:\\Windows",
    "C:\\Program Files",
];

/// Top-level container directories that must never be targeted directly,
/// while still permitting legitimate user home/temp subdirectories inside them.
const PROTECTED_EXACT_ROOTS: &[&str] = &["/Users", "/Volumes", "/var", "/private/var"];

/// Resolves the current user's home directory from environment variables.
///
/// # Returns
/// The resolved [`PathBuf`] for the user's home directory.
///
/// # Errors
/// Returns [`VoltzError::Config`] if neither `HOME` nor `USERPROFILE` is set or non-empty.
pub fn resolve_home_dir() -> VoltzResult<PathBuf> {
    if let Ok(home) = std::env::var("HOME") {
        if !home.trim().is_empty() {
            return Ok(PathBuf::from(home));
        }
    }

    if let Ok(profile) = std::env::var("USERPROFILE") {
        if !profile.trim().is_empty() {
            return Ok(PathBuf::from(profile));
        }
    }

    Err(VoltzError::Config(
        "Unable to resolve user home directory: HOME/USERPROFILE is not set".to_string(),
    ))
}

/// Validates and canonicalizes a user-supplied filesystem path for scanning or analysis.
///
/// Rejects empty paths, parent-directory (`..`) traversal components, and protected OS roots.
///
/// # Arguments
/// * `raw_path` - Raw filesystem path supplied by a caller or IPC boundary.
///
/// # Returns
/// Canonicalized [`PathBuf`] safe for read/scan operations.
///
/// # Errors
/// Returns [`VoltzError::StorageAnalysis`] if the path is empty, contains `..`, cannot be
/// canonicalized, or points to a protected system root.
pub fn validate_user_path(raw_path: &Path) -> VoltzResult<PathBuf> {
    let raw_str = raw_path.to_string_lossy();
    if raw_str.trim().is_empty() {
        return Err(VoltzError::StorageAnalysis {
            path: raw_str.into_owned(),
            reason: "Path cannot be empty".to_string(),
        });
    }

    let expanded_path = if let Some(rest) = raw_str.strip_prefix("~/") {
        resolve_home_dir()?.join(rest)
    } else if raw_str == "~" {
        resolve_home_dir()?
    } else {
        raw_path.to_path_buf()
    };

    if expanded_path
        .components()
        .any(|c| matches!(c, Component::ParentDir))
    {
        return Err(VoltzError::StorageAnalysis {
            path: raw_str.into_owned(),
            reason: "Parent directory traversal ('..') is not permitted".to_string(),
        });
    }

    let canonical = std::fs::canonicalize(&expanded_path).map_err(|e| VoltzError::StorageAnalysis {
        path: raw_str.into_owned(),
        reason: format!("Failed to canonicalize path: {}", e),
    })?;

    if canonical.parent().is_none() || is_protected_system_root(&canonical) {
        return Err(VoltzError::StorageAnalysis {
            path: canonical.display().to_string(),
            reason: "Access to protected system root is not permitted".to_string(),
        });
    }

    Ok(canonical)
}

/// Validates a user-supplied filesystem path intended for deletion or trashing.
///
/// Enforces all [`validate_user_path`] checks and additionally blocks deleting the user's
/// home directory root or `/Applications` root.
///
/// # Arguments
/// * `raw_path` - Raw filesystem path targeted for trash/deletion.
///
/// # Returns
/// Canonicalized [`PathBuf`] safe for trash operations.
///
/// # Errors
/// Returns [`VoltzError::Trash`] if validation fails or targets a protected root.
pub fn validate_trash_path(raw_path: &Path) -> VoltzResult<PathBuf> {
    let canonical = validate_user_path(raw_path).map_err(|e| VoltzError::Trash {
        path: raw_path.display().to_string(),
        reason: e.to_string(),
    })?;

    if canonical == Path::new("/Applications") {
        return Err(VoltzError::Trash {
            path: canonical.display().to_string(),
            reason: "Refusing to trash /Applications root".to_string(),
        });
    }

    if let Ok(home) = resolve_home_dir() {
        if let Ok(canon_home) = std::fs::canonicalize(&home) {
            let protected_user_roots = [
                canon_home.clone(),
                canon_home.join(".ssh"),
                canon_home.join(".gnupg"),
                canon_home.join(".aws"),
                canon_home.join("Library"),
                canon_home.join("Library/Caches"),
                canon_home.join("Library/Logs"),
                canon_home.join("Library/Keychains"),
                canon_home.join("Library/Application Support"),
                canon_home.join("Downloads"),
                canon_home.join("Desktop"),
                canon_home.join("Documents"),
                canon_home.join("Pictures"),
                canon_home.join("Music"),
                canon_home.join("Movies"),
            ];
            if protected_user_roots.contains(&canonical) {
                return Err(VoltzError::Trash {
                    path: canonical.display().to_string(),
                    reason: "Refusing to trash protected user root directory".to_string(),
                });
            }
        }
    }

    Ok(canonical)
}

/// Checks whether a canonical path resides at or inside a protected OS system directory.
fn is_protected_system_root(canonical: &Path) -> bool {
    PROTECTED_EXACT_ROOTS
        .iter()
        .any(|root| canonical == Path::new(root))
        || PROTECTED_SYSTEM_ROOTS
            .iter()
            .any(|root| canonical == Path::new(root) || canonical.starts_with(Path::new(root)))
}

/// Converts a poisoned standard library lock error into a [`VoltzError::Config`].
///
/// # Arguments
/// * `context` - Subsystem name for diagnostic clarity.
///
/// # Returns
/// A closure mapping [`PoisonError`] into [`VoltzError`].
pub fn lock_poisoned<T>(context: &'static str) -> impl FnOnce(PoisonError<T>) -> VoltzError {
    move |_| VoltzError::Config(format!("{} lock was poisoned", context))
}
