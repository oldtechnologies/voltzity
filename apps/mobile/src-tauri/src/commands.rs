//! Tauri IPC commands for Voltzity Mobile companion.

use serde::{Deserialize, Serialize};
use std::path::Path;
use voltzity_core::storage::duplicates::{scan_duplicates, DuplicateGroup};
use voltzity_core::telemetry::memory::MemorySnapshot;
use voltzity_core::telemetry::TelemetryEngine;

/// Mobile device telemetry overview.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct MobileTelemetrySnapshot {
    /// Memory metrics.
    pub memory: MemorySnapshot,
    /// Simulated battery level percentage (0-100).
    pub battery_percentage: f32,
    /// Storage used in bytes.
    pub storage_used_bytes: u64,
    /// Storage total in bytes.
    pub storage_total_bytes: u64,
}

#[tauri::command]
pub fn get_mobile_telemetry() -> Result<MobileTelemetrySnapshot, String> {
    let mut tele = TelemetryEngine::new();
    let memory = tele.get_memory_snapshot();

    Ok(MobileTelemetrySnapshot {
        memory,
        battery_percentage: 84.0,
        storage_used_bytes: 64_000_000_000,
        storage_total_bytes: 128_000_000_000,
    })
}

#[tauri::command]
pub fn scan_mobile_duplicate_media(search_dir: String) -> Result<Vec<DuplicateGroup>, String> {
    scan_duplicates(Path::new(&search_dir), 10_000).map_err(|e| e.to_string())
}
