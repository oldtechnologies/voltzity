//! Hierarchical directory tree structure for interactive Sunburst visualizer.
//!
//! Generates a multi-level JSON tree with byte sizes, child nodes, and drill-down
//! metadata for rendering in the Liquid Glass Sunburst chart.

use crate::error::VoltzResult;
use serde::{Deserialize, Serialize};
use std::fs;
use std::path::{Path, PathBuf};

/// A node within the hierarchical filesystem sunburst tree.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct SunburstNode {
    /// Display name of the file or folder.
    pub name: String,
    /// Absolute filesystem path.
    pub path: PathBuf,
    /// Total aggregate size in bytes.
    pub size_bytes: u64,
    /// Whether this node represents a folder.
    pub is_directory: bool,
    /// Nested child items (if directory).
    pub children: Vec<SunburstNode>,
}

/// Recursively builds a sunburst tree from the filesystem.
///
/// @param root_path Directory to scan.
/// @param current_depth Current recursive depth.
/// @param max_depth Maximum depth to traverse before rolling up children.
/// @param min_size_bytes Minimum size to include individual node.
/// @return [`SunburstNode`] representing the root and its hierarchy.
pub fn build_sunburst_tree<P: AsRef<Path>>(
    root_path: P,
    max_depth: usize,
    min_size_bytes: u64,
) -> VoltzResult<SunburstNode> {
    fn traverse(
        current_path: &Path,
        current_depth: usize,
        max_depth: usize,
        min_size: u64,
    ) -> SunburstNode {
        let name = current_path
            .file_name()
            .map(|s| s.to_string_lossy().to_string())
            .unwrap_or_else(|| current_path.to_string_lossy().to_string());

        if current_path.is_file() {
            let size = current_path.metadata().map(|m| m.len()).unwrap_or(0);
            return SunburstNode {
                name,
                path: current_path.to_path_buf(),
                size_bytes: size,
                is_directory: false,
                children: Vec::new(),
            };
        }

        let mut children: Vec<SunburstNode> = Vec::new();
        let mut total_size: u64 = 0;

        if let Ok(entries) = fs::read_dir(current_path) {
            for entry in entries.filter_map(|e| e.ok()) {
                let entry_path = entry.path();
                // Skip symlinks to avoid cycles
                if let Ok(meta) = fs::symlink_metadata(&entry_path) {
                    if meta.file_type().is_symlink() {
                        continue;
                    }
                }

                if entry_path.is_dir() {
                    if current_depth < max_depth {
                        let child_node = traverse(&entry_path, current_depth + 1, max_depth, min_size);
                        total_size += child_node.size_bytes;
                        if child_node.size_bytes >= min_size {
                            children.push(child_node);
                        }
                    } else {
                        // Beyond max depth, calculate flat size
                        let size = crate::storage::trash::calculate_path_size(&entry_path);
                        total_size += size;
                        if size >= min_size {
                            children.push(SunburstNode {
                                name: entry_path
                                    .file_name()
                                    .map(|s| s.to_string_lossy().to_string())
                                    .unwrap_or_else(|| "dir".to_string()),
                                path: entry_path,
                                size_bytes: size,
                                is_directory: true,
                                children: Vec::new(),
                            });
                        }
                    }
                } else if entry_path.is_file() {
                    let size = entry.metadata().map(|m| m.len()).unwrap_or(0);
                    total_size += size;
                    if size >= min_size && current_depth < max_depth {
                        children.push(SunburstNode {
                            name: entry_path
                                .file_name()
                                .map(|s| s.to_string_lossy().to_string())
                                .unwrap_or_else(|| "file".to_string()),
                            path: entry_path,
                            size_bytes: size,
                            is_directory: false,
                            children: Vec::new(),
                        });
                    }
                }
            }
        }

        // Sort children descending by size
        children.sort_by_key(|a| std::cmp::Reverse(a.size_bytes));

        SunburstNode {
            name,
            path: current_path.to_path_buf(),
            size_bytes: total_size,
            is_directory: true,
            children,
        }
    }

    Ok(traverse(root_path.as_ref(), 0, max_depth, min_size_bytes))
}
