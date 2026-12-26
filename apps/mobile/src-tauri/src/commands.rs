//! Tauri IPC commands for Voltzity Mobile companion.

use serde::{Deserialize, Serialize};
use std::path::Path;
use std::sync::{Arc, Mutex};
use tauri::{Manager, State};
use voltzity_core::storage::duplicates::{scan_duplicates, DuplicateGroup};
use voltzity_core::storage::junk::DetailedJunkFolder;
use voltzity_core::storage::{safe_trash_batch, scan_detailed_junk, TrashResult};
use voltzity_core::telemetry::memory::MemorySnapshot;
use voltzity_core::telemetry::{
    capture_live_battery, AppProcessGroup, BatterySnapshot, CpuSnapshot, NetworkSnapshot,
    TelemetryEngine,
};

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
    /// Full cross-native battery telemetry snapshot.
    pub battery: BatterySnapshot,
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
        battery,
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

/// Captures live all-core average and per-core CPU telemetry on mobile.
#[tauri::command]
pub fn get_cpu_telemetry(state: State<'_, MobileAppState>) -> Result<CpuSnapshot, String> {
    let mut tele = state
        .telemetry
        .lock()
        .map_err(|_| "Telemetry lock poisoned".to_string())?;
    Ok(tele.get_cpu_snapshot())
}

/// Captures live system memory telemetry on mobile.
#[tauri::command]
pub fn get_memory_telemetry(state: State<'_, MobileAppState>) -> Result<MemorySnapshot, String> {
    let mut tele = state
        .telemetry
        .lock()
        .map_err(|_| "Telemetry lock poisoned".to_string())?;
    Ok(tele.get_memory_snapshot())
}

/// Captures live network interface throughput on mobile.
#[tauri::command]
pub fn get_network_telemetry(state: State<'_, MobileAppState>) -> Result<NetworkSnapshot, String> {
    let mut tele = state
        .telemetry
        .lock()
        .map_err(|_| "Telemetry lock poisoned".to_string())?;
    Ok(tele.get_network_snapshot())
}

/// Captures running process groups on mobile.
#[tauri::command]
pub async fn get_process_telemetry(
    state: State<'_, MobileAppState>,
) -> Result<Vec<AppProcessGroup>, String> {
    let telemetry = Arc::clone(&state.telemetry);
    tauri::async_runtime::spawn_blocking(move || {
        let mut tele = telemetry
            .lock()
            .map_err(|_| "Telemetry lock poisoned".to_string())?;
        Ok(tele.get_process_groups(|pid, name| pid <= 1 || name == "voltzity-mobile"))
    })
    .await
    .map_err(|e| format!("Process telemetry task panicked: {}", e))?
}

/// Trims telemetry heap caches on mobile.
#[tauri::command]
pub fn trim_memory_cache(state: State<'_, MobileAppState>) -> Result<usize, String> {
    let mut tele = state
        .telemetry
        .lock()
        .map_err(|_| "Telemetry lock poisoned".to_string())?;
    Ok(tele.trim_cache())
}

/// Scans accessible cache/log directories on mobile (falling back to Tauri app cache dir on Android).
#[tauri::command]
pub async fn scan_detailed_junk_mobile(
    app: tauri::AppHandle,
) -> Result<Vec<DetailedJunkFolder>, String> {
    let cache_dir = app.path().app_cache_dir().ok();
    tauri::async_runtime::spawn_blocking(move || {
        let mut results = scan_detailed_junk(None).unwrap_or_default();
        if results.is_empty() {
            if let Some(dir) = cache_dir {
                if dir.exists() {
                    let size_bytes: u64 = std::fs::read_dir(&dir)
                        .into_iter()
                        .flatten()
                        .flatten()
                        .filter_map(|e| e.metadata().ok())
                        .map(|m| m.len())
                        .sum();
                    results.push(DetailedJunkFolder {
                        id: "android-app-cache".to_string(),
                        title: "App & WebView Cache".to_string(),
                        path: dir.to_string_lossy().to_string(),
                        size_bytes,
                        safety: "Safe".to_string(),
                        description: "Temporary app cache and WebView assets".to_string(),
                        category: "System & App Caches".to_string(),
                    });
                }
            }
        }
        Ok(results)
    })
    .await
    .map_err(|e| format!("Junk scan task panicked: {}", e))?
}

/// Safely trashes/removes validated user-selected paths on mobile.
#[tauri::command]
pub async fn trash_items(paths: Vec<String>, dry_run: bool) -> Result<TrashResult, String> {
    tauri::async_runtime::spawn_blocking(move || {
        let mut validated = Vec::with_capacity(paths.len());
        for raw in paths {
            let p = voltzity_core::utils::validate_trash_path(Path::new(&raw))
                .map_err(|e| e.to_string())?;
            validated.push(p);
        }
        safe_trash_batch(&validated, dry_run).map_err(|e| e.to_string())
    })
    .await
    .map_err(|e| format!("Trash task panicked: {}", e))?
}
