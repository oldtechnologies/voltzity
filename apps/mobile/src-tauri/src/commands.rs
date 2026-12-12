//! Tauri IPC commands for Voltzity Mobile companion.

use serde::{Deserialize, Serialize};
use std::path::Path;
use std::sync::{Arc, Mutex};
use tauri::State;
use voltzity_core::storage::duplicates::{scan_duplicates, DuplicateGroup};
use voltzity_core::telemetry::memory::MemorySnapshot;
use voltzity_core::telemetry::{capture_live_battery, TelemetryEngine};

/// Shared mobile application state managed by Tauri.
pub struct MobileAppState {
    /// Thread-safe telemetry engine reused across IPC calls.
    pub telemetry: Arc<Mutex<TelemetryEngine>>,
}

/// Mobile device telemetry overview.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct MobileTelemetrySnapshot {
    /// Memory metrics.
    pub memory: MemorySnapshot,
    /// Battery level percentage (0-100).
    pub battery_percentage: f32,
    /// Storage used in bytes.
    pub storage_used_bytes: u64,
    /// Storage total in bytes.
    pub storage_total_bytes: u64,
}

/// Captures live memory, battery, and storage telemetry for the mobile companion.
///
/// # Arguments
/// * `state` - Managed [`MobileAppState`].
///
/// # Errors
/// Returns an error string if the telemetry lock is poisoned.
#[tauri::command]
pub fn get_mobile_telemetry(
    state: State<'_, MobileAppState>,
) -> Result<MobileTelemetrySnapshot, String> {
    let mut tele = state
        .telemetry
        .lock()
        .map_err(|_| "Telemetry lock poisoned".to_string())?;
    let memory = tele.get_memory_snapshot();
    drop(tele);

    let battery = capture_live_battery();
    let (storage_used_bytes, storage_total_bytes) =
        voltzity_core::storage::get_root_disk_usage_bytes();

    Ok(MobileTelemetrySnapshot {
        memory,
        battery_percentage: battery.charge_percent as f32,
        storage_used_bytes,
        storage_total_bytes,
    })
}

/// Scans a user-validated mobile media directory for duplicate files on a blocking worker thread.
///
/// # Arguments
/// * `search_dir` - Target directory path string.
///
/// # Errors
/// Returns an error string if path validation or duplicate scanning fails.
#[tauri::command]
pub async fn scan_mobile_duplicate_media(
    search_dir: String,
) -> Result<Vec<DuplicateGroup>, String> {
    tauri::async_runtime::spawn_blocking(move || {
        let validated = voltzity_core::utils::validate_user_path(Path::new(&search_dir))
            .map_err(|e| e.to_string())?;
        scan_duplicates(&validated, 10_000).map_err(|e| e.to_string())
    })
    .await
    .map_err(|e| format!("Mobile duplicate scan task panicked: {}", e))?
}
