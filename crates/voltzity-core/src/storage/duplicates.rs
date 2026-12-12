//! Two-stage duplicate file scanner using size grouping and BLAKE3 cryptographic hashing.
//!
//! Minimizes disk I/O by grouping files by byte length, computing a 64 KB header hash,
//! and only performing full cryptographic hashing on confirmed candidates.

use crate::error::VoltzResult;
use serde::{Deserialize, Serialize};
use std::collections::HashMap;
use std::fs::File;
use std::io::{BufReader, Read};
use std::path::{Path, PathBuf};
use walkdir::WalkDir;

/// Size of the partial header chunk sampled during stage 2 (64 KB).
const HEADER_CHUNK_SIZE: usize = 64 * 1024;

/// A group of duplicate files sharing identical cryptographic content.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct DuplicateGroup {
    /// Full BLAKE3 hex hash digest.
    pub hash: String,
    /// Size of each duplicate file in bytes.
    pub file_size_bytes: u64,
    /// Original / canonical file path (recommended to keep).
    pub original: PathBuf,
    /// Redundant copy paths eligible for deletion.
    pub duplicates: Vec<PathBuf>,
    /// Total recoverable space (file_size_bytes * duplicates.len()).
    pub recoverable_bytes: u64,
}

/// Computes the BLAKE3 hash of up to the first 64 KB of a file.
///
/// Loops on `read` until either `HEADER_CHUNK_SIZE` bytes are read or EOF is reached.
fn compute_header_hash(path: &Path) -> std::io::Result<String> {
    let file = File::open(path)?;
    let mut reader = BufReader::new(file);
    let mut buffer = [0u8; HEADER_CHUNK_SIZE];
    let mut total_read = 0;

    while total_read < HEADER_CHUNK_SIZE {
        let count = reader.read(&mut buffer[total_read..])?;
        if count == 0 {
            break;
        }
        total_read += count;
    }

    let mut hasher = blake3::Hasher::new();
    hasher.update(&buffer[..total_read]);
    Ok(hasher.finalize().to_hex().to_string())
}

/// Computes the complete BLAKE3 cryptographic hash of a file.
///
/// @param path Target file path.
/// @return Hex encoded full file hash.
fn compute_full_hash(path: &Path) -> std::io::Result<String> {
    let file = File::open(path)?;
    let mut reader = BufReader::new(file);
    let mut hasher = blake3::Hasher::new();
    let mut buffer = [0u8; 65536];

    loop {
        let count = reader.read(&mut buffer)?;
        if count == 0 {
            break;
        }
        hasher.update(&buffer[..count]);
    }

    Ok(hasher.finalize().to_hex().to_string())
}

/// Scans a directory recursively for duplicate files using multi-stage hashing.
///
/// @param root_path Directory to scan.
/// @param min_size_bytes Ignore files smaller than this threshold (e.g. 1024 bytes).
/// @return Vector of [`DuplicateGroup`] sorted by recoverable bytes descending.
pub fn scan_duplicates<P: AsRef<Path>>(
    root_path: P,
    min_size_bytes: u64,
) -> VoltzResult<Vec<DuplicateGroup>> {
    let root = root_path.as_ref();

    // Stage 1: Group files by exact byte length
    let mut size_buckets: HashMap<u64, Vec<PathBuf>> = HashMap::new();
    for entry in WalkDir::new(root).into_iter().filter_map(|e| e.ok()) {
        if entry.file_type().is_file() {
            if let Ok(meta) = entry.metadata() {
                let size = meta.len();
                if size >= min_size_bytes {
                    size_buckets.entry(size).or_default().push(entry.path().to_path_buf());
                }
            }
        }
    }

    // Stage 2: Partition multi-file size buckets directly by 64 KB header hash
    let mut header_buckets: HashMap<(u64, String), Vec<PathBuf>> = HashMap::new();
    for (size, files) in size_buckets.into_iter().filter(|(_, files)| files.len() > 1) {
        for file in files {
            if let Ok(header_hash) = compute_header_hash(&file) {
                header_buckets
                    .entry((size, header_hash))
                    .or_default()
                    .push(file);
            }
        }
    }

    // Stage 3: Full BLAKE3 cryptographic hash verification
    let mut full_hash_buckets: HashMap<String, (u64, Vec<PathBuf>)> = HashMap::new();
    for ((size, _), files) in header_buckets {
        if files.len() > 1 {
            for file in files {
                if let Ok(full_hash) = compute_full_hash(&file) {
                    full_hash_buckets
                        .entry(full_hash)
                        .or_insert_with(|| (size, Vec::new()))
                        .1
                        .push(file);
                }
            }
        }
    }

    // Construct final DuplicateGroup objects
    let mut duplicate_groups: Vec<DuplicateGroup> = Vec::new();
    for (hash, (size, mut files)) in full_hash_buckets {
        if files.len() > 1 {
            // Sort deterministically by path
            files.sort();
            let original = files.remove(0);
            let recoverable_bytes = (files.len() as u64) * size;

            duplicate_groups.push(DuplicateGroup {
                hash,
                file_size_bytes: size,
                original,
                duplicates: files,
                recoverable_bytes,
            });
        }
    }

    // Sort descending by space that can be recovered
    duplicate_groups.sort_by_key(|a| std::cmp::Reverse(a.recoverable_bytes));
    Ok(duplicate_groups)
}
