//! Multi-module storage engine for Voltzity.
//!
//! Provides trash operations, duplicate detection, sunburst tree generation,
//! developer bloat scanning, junk cleaning, and application uninstallation.

pub mod developer_bloat;
pub mod duplicates;
pub mod junk;
pub mod sunburst;
pub mod trash;
pub mod uninstaller;

pub use developer_bloat::{scan_developer_bloat, BloatCategory, BloatItem};
pub use duplicates::{scan_duplicates, DuplicateGroup};
pub use junk::{
    scan_detailed_junk, scan_junk, scan_log_files, DetailedJunkFolder, JunkItem, JunkType,
};
pub use sunburst::{build_sunburst_tree, SunburstNode};
pub use trash::{
    calculate_path_size, get_root_disk_usage_bytes, get_root_disk_usage_percent, safe_trash,
    safe_trash_batch, TrashResult,
};
pub use uninstaller::{scan_installed_apps, AppAssociatedItem, InstalledAppPackage};
