//! Tauri IPC command endpoints dispatching frontend calls to `voltzity-core`.

use std::path::{Path, PathBuf};
use std::sync::Arc;
use voltzity_core::autopilot::{
    AutoPilotAction, AutoPilotDatabase, AutoPilotRule, OptimizationHistoryRecord,
};
use voltzity_core::diagnostics::{
    generate_diagnostics_bundle, log_error, log_info, log_perf, log_warn,
};
use voltzity_core::error::VoltzError;
use voltzity_core::hibernation::HibernationManager;
use voltzity_core::license::{LicenseManager, LicenseTier};
use voltzity_core::storage::{
    build_sunburst_tree, safe_trash_batch, scan_developer_bloat, scan_duplicates,
    scan_installed_apps, scan_junk, BloatItem, DuplicateGroup, InstalledAppPackage, JunkItem,
    SunburstNode, TrashResult,
};
use voltzity_core::sync::{discover_lan_host_ips, LanServerState};
use voltzity_core::telemetry::{
    AppProcessGroup, BatterySnapshot, CpuSnapshot, MemorySnapshot, NetworkSnapshot, TelemetryEngine,
};

/// Maximum sunburst recursion depth permitted over IPC to prevent stack/walk exhaustion.
const MAX_SUNBURST_DEPTH: usize = 16;

/// Serializable IPC error wrapper converting internal errors cleanly into Tauri string errors.
#[derive(Debug)]
pub struct CommandError(pub String);

impl serde::Serialize for CommandError {
    fn serialize<S>(&self, serializer: S) -> Result<S::Ok, S::Error>
    where
        S: serde::Serializer,
    {
        serializer.serialize_str(&self.0)
    }
}

impl From<VoltzError> for CommandError {
    fn from(err: VoltzError) -> Self {
        Self(err.to_string())
    }
}

impl From<std::io::Error> for CommandError {
    fn from(err: std::io::Error) -> Self {
        Self(err.to_string())
    }
}

impl From<tokio::task::JoinError> for CommandError {
    fn from(err: tokio::task::JoinError) -> Self {
        Self(format!("Background task failed: {}", err))
    }
}

impl From<tauri::Error> for CommandError {
    fn from(err: tauri::Error) -> Self {
        Self(err.to_string())
    }
}

impl From<String> for CommandError {
    fn from(err: String) -> Self {
        Self(err)
    }
}

/// Global desktop application state container.
pub struct AppState {
    /// Thread-safe telemetry monitor shared across async blocking tasks.
    pub telemetry: Arc<std::sync::Mutex<TelemetryEngine>>,
    /// Hibernation manager shared across async blocking tasks.
    pub hibernation: Arc<HibernationManager>,
    /// AutoPilot SQLite database.
    pub db: Arc<AutoPilotDatabase>,
    /// License entitlement manager.
    pub license: LicenseManager,
    /// Local LAN pairing server state.
    pub lan_state: Arc<LanServerState>,
}

/// Captures live system memory metrics.
#[tauri::command]
pub fn get_memory_telemetry(state: tauri::State<AppState>) -> Result<MemorySnapshot, CommandError> {
    let start = std::time::Instant::now();
    let mut tele = state
        .telemetry
        .lock()
        .map_err(|_| CommandError("Telemetry lock poisoned".to_string()))?;
    let snapshot = tele.get_memory_snapshot();
    log_perf("IPC", "get_memory_telemetry", start.elapsed().as_millis());
    Ok(snapshot)
}

/// Captures live CPU utilization (average across all cores and per-core breakdown).
#[tauri::command]
pub fn get_cpu_telemetry(state: tauri::State<AppState>) -> Result<CpuSnapshot, CommandError> {
    let start = std::time::Instant::now();
    let mut tele = state
        .telemetry
        .lock()
        .map_err(|_| CommandError("Telemetry lock poisoned".to_string()))?;
    let snapshot = tele.get_cpu_snapshot();
    log_perf("IPC", "get_cpu_telemetry", start.elapsed().as_millis());
    Ok(snapshot)
}

/// Captures live network interface throughput and cumulative transfer totals.
#[tauri::command]
pub fn get_network_telemetry(state: tauri::State<AppState>) -> Result<NetworkSnapshot, CommandError> {
    let start = std::time::Instant::now();
    let mut tele = state
        .telemetry
        .lock()
        .map_err(|_| CommandError("Telemetry lock poisoned".to_string()))?;
    let snapshot = tele.get_network_snapshot();
    log_perf("IPC", "get_network_telemetry", start.elapsed().as_millis());
    Ok(snapshot)
}

/// Captures live battery and power metrics.
#[tauri::command]
pub fn get_battery_telemetry() -> Result<BatterySnapshot, CommandError> {
    let start = std::time::Instant::now();
    let snapshot = voltzity_core::telemetry::capture_live_battery();
    log_perf("IPC", "get_battery_telemetry", start.elapsed().as_millis());
    Ok(snapshot)
}

/// Captures aggregated per-application process groups on a blocking worker thread.
#[tauri::command]
pub async fn get_process_telemetry(
    state: tauri::State<'_, AppState>,
) -> Result<Vec<AppProcessGroup>, CommandError> {
    let telemetry = Arc::clone(&state.telemetry);
    let hibernation = Arc::clone(&state.hibernation);

    tokio::task::spawn_blocking(move || {
        let start = std::time::Instant::now();
        let mut tele = telemetry
            .lock()
            .map_err(|_| CommandError("Telemetry lock poisoned".to_string()))?;
        let whitelist = hibernation.whitelist();
        let groups = tele.get_process_groups(|pid, name| whitelist.is_protected(pid, name));
        log_perf("IPC", "get_process_telemetry", start.elapsed().as_millis());
        Ok(groups)
    })
    .await?
}

/// Suspends (freezes) a non-whitelisted application process by PID.
#[tauri::command]
pub fn freeze_app_process(
    pid: u32,
    name: String,
    state: tauri::State<AppState>,
) -> Result<(), CommandError> {
    Ok(state.hibernation.freeze_process(pid, &name)?)
}

/// Resumes (wakes) a previously suspended application process by PID.
#[tauri::command]
pub fn wake_app_process(pid: u32, state: tauri::State<AppState>) -> Result<(), CommandError> {
    Ok(state.hibernation.wake_process(pid)?)
}

/// Scans standard OS and browser junk directories on a blocking worker thread.
#[tauri::command]
pub async fn scan_storage_junk() -> Result<Vec<JunkItem>, CommandError> {
    tokio::task::spawn_blocking(move || Ok(scan_junk(None)?)).await?
}

/// Scans a user-validated directory for duplicate files on a blocking worker thread.
#[tauri::command]
pub async fn scan_duplicate_files(
    path: String,
    min_size_bytes: u64,
) -> Result<Vec<DuplicateGroup>, CommandError> {
    tokio::task::spawn_blocking(move || {
        let validated = voltzity_core::utils::validate_user_path(Path::new(&path))?;
        Ok(scan_duplicates(&validated, min_size_bytes)?)
    })
    .await?
}

/// Scans a user-validated directory for stale developer build artifacts on a blocking worker thread.
#[tauri::command]
pub async fn scan_dev_bloat(
    path: String,
    min_age_days: u32,
) -> Result<Vec<BloatItem>, CommandError> {
    tokio::task::spawn_blocking(move || {
        let validated = voltzity_core::utils::validate_user_path(Path::new(&path))?;
        Ok(scan_developer_bloat(&validated, min_age_days)?)
    })
    .await?
}

/// Scans installed applications in `/Applications` and `~/Applications` on a blocking worker thread.
#[tauri::command]
pub async fn scan_app_uninstaller() -> Result<Vec<InstalledAppPackage>, CommandError> {
    tokio::task::spawn_blocking(move || {
        let mut app_dirs = vec![PathBuf::from("/Applications")];
        if let Ok(home) = voltzity_core::utils::resolve_home_dir() {
            let user_apps = home.join("Applications");
            if user_apps.exists() {
                app_dirs.push(user_apps);
            }
        }
        Ok(scan_installed_apps(&app_dirs, None)?)
    })
    .await?
}

/// Builds a bounded storage sunburst tree for a user-validated root path on a blocking worker thread.
#[tauri::command]
pub async fn get_sunburst_data(
    path: String,
    max_depth: usize,
) -> Result<SunburstNode, CommandError> {
    tokio::task::spawn_blocking(move || {
        let validated = voltzity_core::utils::validate_user_path(Path::new(&path))?;
        let bounded_depth = max_depth.clamp(1, MAX_SUNBURST_DEPTH);
        Ok(build_sunburst_tree(&validated, bounded_depth, 1_048_576)?)
    })
    .await?
}

/// Validates and moves a batch of user-specified paths to the OS Trash on a blocking worker thread.
#[tauri::command]
pub async fn trash_items(
    paths: Vec<String>,
    dry_run: bool,
) -> Result<TrashResult, CommandError> {
    tokio::task::spawn_blocking(move || {
        let mut validated_paths = Vec::with_capacity(paths.len());
        for raw in paths {
            let validated = voltzity_core::utils::validate_trash_path(Path::new(&raw))?;
            validated_paths.push(validated);
        }
        Ok(safe_trash_batch(&validated_paths, dry_run)?)
    })
    .await?
}

/// Lists all persisted Auto-Pilot rules.
#[tauri::command]
pub fn list_autopilot_rules(
    state: tauri::State<AppState>,
) -> Result<Vec<AutoPilotRule>, CommandError> {
    Ok(state.db.list_rules()?)
}

/// Adds a new Auto-Pilot rule to the SQLite repository.
#[tauri::command]
pub fn add_autopilot_rule(
    name: String,
    ram_threshold: Option<f64>,
    idle_minutes: Option<u32>,
    action: String,
    state: tauri::State<AppState>,
) -> Result<i64, CommandError> {
    let action_enum = action.parse::<AutoPilotAction>()?;
    Ok(state
        .db
        .insert_rule(&name, ram_threshold, idle_minutes, action_enum)?)
}

/// Lists recent optimization history records up to `limit`.
#[tauri::command]
pub fn list_optimization_history(
    limit: usize,
    state: tauri::State<AppState>,
) -> Result<Vec<OptimizationHistoryRecord>, CommandError> {
    Ok(state.db.list_history(limit)?)
}

/// Records a completed optimization event into the SQLite history log.
#[tauri::command]
pub fn record_optimization_action(
    action: String,
    target: String,
    freed_bytes: u64,
    state: tauri::State<AppState>,
) -> Result<(), CommandError> {
    Ok(state.db.record_history(&action, &target, freed_bytes)?)
}

/// Returns the active license tier (`Free` or `Pro`).
#[tauri::command]
pub fn get_license_tier(state: tauri::State<AppState>) -> Result<LicenseTier, CommandError> {
    Ok(state.license.current_tier())
}

/// Enables or disables the developer demo Pro override (debug builds only).
#[tauri::command]
pub fn toggle_demo_pro(enabled: bool, state: tauri::State<AppState>) -> Result<(), CommandError> {
    #[cfg(debug_assertions)]
    {
        state.license.set_demo_override(enabled);
        Ok(())
    }
    #[cfg(not(debug_assertions))]
    {
        let _ = (enabled, state);
        Err(CommandError(
            "Demo Pro toggle is disabled in release builds.".to_string(),
        ))
    }
}

/// Returns the active 6-digit LAN pairing PIN.
#[tauri::command]
pub fn get_lan_pairing_pin(state: tauri::State<AppState>) -> Result<String, CommandError> {
    Ok(state.lan_state.get_pin())
}

/// Rotates and returns a fresh 6-digit LAN pairing PIN.
#[tauri::command]
pub fn refresh_lan_pairing_pin(state: tauri::State<AppState>) -> Result<String, CommandError> {
    Ok(state.lan_state.refresh_pin())
}

/// Retrieves active connected mobile companion device details if paired.
#[tauri::command]
pub fn get_connected_mobile_device(
    state: tauri::State<AppState>,
) -> Result<Option<voltzity_core::sync::ConnectedDevice>, CommandError> {
    Ok(state.lan_state.get_connected_device())
}

/// Disconnects the active connected mobile device and invalidates session tokens.
#[tauri::command]
pub fn disconnect_mobile_device(state: tauri::State<AppState>) -> Result<(), CommandError> {
    state.lan_state.disconnect_device();
    Ok(())
}

/// Sets the desktop temporary PIN connection timeout preset (60s, 3600s, or 5184000s).
#[tauri::command]
pub fn set_lan_timeout_preset(
    timeout_secs: u64,
    state: tauri::State<AppState>,
) -> Result<(), CommandError> {
    state.lan_state.set_timeout_preset(timeout_secs);
    Ok(())
}

/// Retrieves the active desktop temporary connection timeout preset in seconds.
#[tauri::command]
pub fn get_lan_timeout_preset(state: tauri::State<AppState>) -> Result<u64, CommandError> {
    Ok(state.lan_state.get_timeout_preset())
}

/// Configures desktop account email for direct account pairing.
#[tauri::command]
pub fn set_lan_account_email(
    email: String,
    state: tauri::State<AppState>,
) -> Result<(), CommandError> {
    state.lan_state.set_account_email(email);
    Ok(())
}

/// Discovers local LAN host IP addresses (including the Android emulator loopback alias).
#[tauri::command]
pub async fn get_lan_host_ips() -> Result<Vec<String>, CommandError> {
    tokio::task::spawn_blocking(move || {
        let mut ips = vec!["10.0.2.2 (Android Emulator)".to_string()];
        for ip in discover_lan_host_ips() {
            if !ips.contains(&ip) {
                ips.push(ip);
            }
        }
        ips
    })
    .await
    .map_err(CommandError::from)
}

/// Installs the Native Messaging host manifest for the specified browser.
#[tauri::command]
pub fn install_browser_manifest(browser: String) -> Result<String, CommandError> {
    use crate::native_messaging::{install_manifest, SupportedBrowser};
    let target = browser.parse::<SupportedBrowser>()?;
    let path = install_manifest(target, None)?;
    Ok(path.to_string_lossy().to_string())
}

/// Exports a compressed diagnostics ZIP bundle into `~/Downloads` on a blocking worker thread.
#[tauri::command]
pub async fn export_diagnostics_zip() -> Result<String, CommandError> {
    log_info("Diagnostics", "export_diagnostics_zip invoked by user");
    tokio::task::spawn_blocking(move || {
        let zip_path = generate_diagnostics_bundle(None)?;
        Ok(zip_path.to_string_lossy().to_string())
    })
    .await?
}

/// Forwards frontend log entries into the persistent Rust diagnostic log.
#[tauri::command]
pub fn write_frontend_log(
    level: String,
    module: String,
    message: String,
) -> Result<(), CommandError> {
    match level.to_uppercase().as_str() {
        "ERROR" => log_error(&module, &message),
        "WARN" => log_warn(&module, &message),
        _ => log_info(&module, &message),
    }
    Ok(())
}

/// Trims internal Rust telemetry caches and releases unused heap pages back to the OS.
#[tauri::command]
pub fn trim_memory_cache(state: tauri::State<AppState>) -> Result<usize, CommandError> {
    let mut tel = state
        .telemetry
        .lock()
        .map_err(|_| CommandError("Telemetry lock poisoned".to_string()))?;
    let freed = tel.trim_cache();
    log_info(
        "Memory",
        &format!(
            "Completed native heap cache trim: {} bytes released to kernel",
            freed
        ),
    );
    Ok(freed)
}

/// Triggers native macOS window dragging from client-side toolbar mouse down.
#[tauri::command]
pub fn start_window_drag(window: tauri::Window) -> Result<(), CommandError> {
    Ok(window.start_dragging()?)
}

/// Itemized directory candidate for selective cleanup inspection in the Storage Cleaner UI.
#[derive(Debug, Clone, serde::Serialize, serde::Deserialize)]
pub struct DetailedJunkFolder {
    /// Unique identifier for UI selection.
    pub id: String,
    /// Parent category (e.g., `'Browser Cache'`, `'Developer Artifacts'`).
    pub category: String,
    /// Human-friendly folder name.
    pub name: String,
    /// Absolute filesystem path.
    pub path: String,
    /// Total folder size in bytes.
    pub size_bytes: u64,
    /// Total number of direct entries in the directory.
    pub file_count: usize,
    /// Whether safely pre-selected by default.
    pub selected: bool,
}

/// Scans individual subfolders and cache directories for granular inspection on a blocking thread.
#[tauri::command]
pub async fn scan_detailed_junk() -> Result<Vec<DetailedJunkFolder>, CommandError> {
    tokio::task::spawn_blocking(move || {
        let core_items = voltzity_core::storage::scan_detailed_junk(None)?;
        let results = core_items
            .into_iter()
            .map(|item| {
                let file_count = std::fs::read_dir(&item.path)
                    .map(|entries| entries.count())
                    .unwrap_or(0);
                DetailedJunkFolder {
                    id: item.id,
                    category: item.category,
                    name: item.title,
                    path: item.path,
                    size_bytes: item.size_bytes,
                    file_count,
                    selected: item.safety == "Safe",
                }
            })
            .collect();
        Ok(results)
    })
    .await?
}

/// Safety whitelist state returned to the Settings UI.
#[derive(Debug, Clone, serde::Serialize, serde::Deserialize)]
pub struct SafetyWhitelistDto {
    /// Built-in OS/system processes that are always protected.
    pub system_apps: Vec<String>,
    /// User-pinned application names excluded from hibernation.
    pub pinned_apps: Vec<String>,
}

/// Built-in system process names displayed in Settings.
const DISPLAY_SYSTEM_APPS: &[&str] = &[
    "WindowServer",
    "loginwindow",
    "Finder",
    "Dock",
    "Terminal",
    "iTerm2",
    "SystemUIServer",
    "ControlCenter",
];

/// Resolves the persistent safety whitelist JSON path inside Application Support.
fn whitelist_storage_path() -> Option<PathBuf> {
    voltzity_core::utils::resolve_home_dir()
        .ok()
        .map(|h| h.join("Library/Application Support/Voltzity/whitelist.json"))
}

/// Loads persisted user-pinned application names from disk.
pub fn load_persisted_whitelist() -> Vec<String> {
    whitelist_storage_path()
        .and_then(|p| std::fs::read_to_string(p).ok())
        .and_then(|raw| serde_json::from_str::<Vec<String>>(&raw).ok())
        .unwrap_or_default()
}

/// Persists user-pinned application names to disk.
fn save_persisted_whitelist(apps: &[String]) {
    if let Some(path) = whitelist_storage_path() {
        if let Some(parent) = path.parent() {
            let _ = std::fs::create_dir_all(parent);
        }
        if let Ok(json) = serde_json::to_string_pretty(apps) {
            let _ = std::fs::write(path, json);
        }
    }
}

/// Returns system-protected and user-pinned applications.
#[tauri::command]
pub fn get_safety_whitelist(state: tauri::State<AppState>) -> Result<SafetyWhitelistDto, CommandError> {
    let whitelist = state.hibernation.whitelist();
    Ok(SafetyWhitelistDto {
        system_apps: DISPLAY_SYSTEM_APPS.iter().map(|s| (*s).to_string()).collect(),
        pinned_apps: whitelist.list_pinned_apps(),
    })
}

/// Pins a user-specified application name to the hibernation safety whitelist.
#[tauri::command]
pub fn add_whitelist_app(
    app_name: String,
    state: tauri::State<AppState>,
) -> Result<Vec<String>, CommandError> {
    let trimmed = app_name.trim();
    if trimmed.is_empty() {
        return Err(CommandError("Application name cannot be empty".to_string()));
    }
    let whitelist = state.hibernation.whitelist();
    whitelist.pin_app(trimmed);
    let pinned = whitelist.list_pinned_apps();
    save_persisted_whitelist(&pinned);
    Ok(pinned)
}

/// Removes a user-pinned application name from the hibernation safety whitelist.
#[tauri::command]
pub fn remove_whitelist_app(
    app_name: String,
    state: tauri::State<AppState>,
) -> Result<Vec<String>, CommandError> {
    let whitelist = state.hibernation.whitelist();
    whitelist.unpin_app(app_name.trim());
    let pinned = whitelist.list_pinned_apps();
    save_persisted_whitelist(&pinned);
    Ok(pinned)
}

/// Update check status returned by `check_for_updates`.
#[derive(Debug, Clone, serde::Serialize, serde::Deserialize)]
pub struct UpdateCheckResult {
    /// Currently running application version.
    pub current_version: String,
    /// Latest available release version if reachable.
    pub latest_version: String,
    /// Whether a newer release is available.
    pub update_available: bool,
    /// Optional release/installer download URL.
    pub download_url: Option<String>,
    /// Human-readable status summary.
    pub message: String,
}

/// Checks GitHub Releases for a newer Voltzity Desktop version without blocking the UI thread.
#[tauri::command]
pub async fn check_for_updates(app_handle: tauri::AppHandle) -> Result<UpdateCheckResult, CommandError> {
    let current_version = app_handle.package_info().version.to_string();
    tokio::task::spawn_blocking(move || {
        let output = std::process::Command::new("curl")
            .args([
                "-fsSL",
                "--max-time",
                "5",
                "-H",
                "Accept: application/vnd.github+json",
                "https://api.github.com/repos/oldtechnologies/voltzity/releases/latest",
            ])
            .output();

        match output {
            Ok(out) if out.status.success() => {
                let body = String::from_utf8_lossy(&out.stdout);
                if let Ok(json) = serde_json::from_str::<serde_json::Value>(&body) {
                    let tag = json["tag_name"]
                        .as_str()
                        .unwrap_or(&current_version)
                        .trim_start_matches('v')
                        .to_string();
                    let url = json["html_url"].as_str().map(|s| s.to_string());
                    let is_newer = tag != current_version && !tag.is_empty();
                    let message = if is_newer {
                        format!("Update v{} is available (current v{}).", tag, current_version)
                    } else {
                        format!("You are up to date (v{}).", current_version)
                    };
                    return Ok(UpdateCheckResult {
                        current_version,
                        latest_version: tag,
                        update_available: is_newer,
                        download_url: url,
                        message,
                    });
                }
            }
            _ => {}
        }

        Ok(UpdateCheckResult {
            current_version: current_version.clone(),
            latest_version: current_version.clone(),
            update_available: false,
            download_url: None,
            message: format!("You are on v{} (no newer public release found).", current_version),
        })
    })
    .await?
}

/// Restarts the running desktop application.
#[tauri::command]
pub fn restart_application(app_handle: tauri::AppHandle) {
    app_handle.restart();
}
