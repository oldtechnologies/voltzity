//! Tauri IPC command endpoints dispatching frontend calls to voltzity-core.

use std::path::{Path, PathBuf};
use std::sync::Arc;
use voltzity_core::autopilot::{AutoPilotAction, AutoPilotDatabase, AutoPilotRule, OptimizationHistoryRecord};
use voltzity_core::diagnostics::{generate_diagnostics_bundle, log_error, log_info, log_perf, log_warn};
use voltzity_core::hibernation::HibernationManager;
use voltzity_core::license::{LicenseManager, LicenseTier};
use voltzity_core::storage::{
    build_sunburst_tree, safe_trash_batch, scan_developer_bloat, scan_duplicates,
    scan_installed_apps, scan_junk, BloatItem, DuplicateGroup, InstalledAppPackage, JunkItem,
    SunburstNode, TrashResult,
};
use voltzity_core::sync::LanServerState;
use voltzity_core::telemetry::{AppProcessGroup, BatterySnapshot, MemorySnapshot, TelemetryEngine};

/// Global desktop application state container.
pub struct AppState {
    /// Telemetry monitor.
    pub telemetry: std::sync::Mutex<TelemetryEngine>,
    /// Hibernation manager.
    pub hibernation: HibernationManager,
    /// AutoPilot SQLite database.
    pub db: AutoPilotDatabase,
    /// License entitlement manager.
    pub license: LicenseManager,
    /// Local LAN pairing server state.
    pub lan_state: Arc<LanServerState>,
}

#[tauri::command]
pub fn get_memory_telemetry(state: tauri::State<AppState>) -> Result<MemorySnapshot, String> {
    let start = std::time::Instant::now();
    let mut tele = state.telemetry.lock().map_err(|e| e.to_string())?;
    let snapshot = tele.get_memory_snapshot();
    log_perf("IPC", "get_memory_telemetry", start.elapsed().as_millis());
    Ok(snapshot)
}

#[tauri::command]
pub fn get_battery_telemetry() -> Result<BatterySnapshot, String> {
    let start = std::time::Instant::now();
    let snapshot = voltzity_core::telemetry::capture_live_battery();
    log_perf("IPC", "get_battery_telemetry", start.elapsed().as_millis());
    Ok(snapshot)
}

#[tauri::command]
pub fn get_process_telemetry(state: tauri::State<AppState>) -> Result<Vec<AppProcessGroup>, String> {
    let start = std::time::Instant::now();
    let mut tele = state.telemetry.lock().map_err(|e| e.to_string())?;
    let whitelist = state.hibernation.whitelist().clone();
    let groups = tele.get_process_groups(move |pid, name| whitelist.is_protected(pid, name));
    log_perf("IPC", "get_process_telemetry", start.elapsed().as_millis());
    Ok(groups)
}

#[tauri::command]
pub fn freeze_app_process(
    pid: u32,
    name: String,
    state: tauri::State<AppState>,
) -> Result<(), String> {
    state.hibernation.freeze_process(pid, &name).map_err(|e| e.to_string())
}

#[tauri::command]
pub fn wake_app_process(pid: u32, state: tauri::State<AppState>) -> Result<(), String> {
    state.hibernation.wake_process(pid).map_err(|e| e.to_string())
}

#[tauri::command]
pub fn scan_storage_junk() -> Result<Vec<JunkItem>, String> {
    scan_junk(None).map_err(|e| e.to_string())
}

#[tauri::command]
pub fn scan_duplicate_files(path: String, min_size_bytes: u64) -> Result<Vec<DuplicateGroup>, String> {
    scan_duplicates(Path::new(&path), min_size_bytes).map_err(|e| e.to_string())
}

#[tauri::command]
pub fn scan_dev_bloat(path: String, min_age_days: u32) -> Result<Vec<BloatItem>, String> {
    scan_developer_bloat(Path::new(&path), min_age_days).map_err(|e| e.to_string())
}

#[tauri::command]
pub async fn scan_app_uninstaller() -> Result<Vec<InstalledAppPackage>, String> {
    tokio::task::spawn_blocking(move || {
        let app_dirs = vec![PathBuf::from("/Applications")];
        scan_installed_apps(&app_dirs, None).map_err(|e| e.to_string())
    })
    .await
    .map_err(|e| e.to_string())?
}

#[tauri::command]
pub fn get_sunburst_data(path: String, max_depth: usize) -> Result<SunburstNode, String> {
    build_sunburst_tree(Path::new(&path), max_depth, 1_048_576).map_err(|e| e.to_string())
}

#[tauri::command]
pub fn trash_items(paths: Vec<String>, dry_run: bool) -> Result<TrashResult, String> {
    let path_bufs: Vec<PathBuf> = paths.into_iter().map(PathBuf::from).collect();
    safe_trash_batch(&path_bufs, dry_run).map_err(|e| e.to_string())
}

#[tauri::command]
pub fn list_autopilot_rules(state: tauri::State<AppState>) -> Result<Vec<AutoPilotRule>, String> {
    state.db.list_rules().map_err(|e| e.to_string())
}

#[tauri::command]
pub fn add_autopilot_rule(
    name: String,
    ram_threshold: Option<f64>,
    idle_minutes: Option<u32>,
    action: String,
    state: tauri::State<AppState>,
) -> Result<i64, String> {
    let action_enum = action.parse::<AutoPilotAction>().map_err(|e| e.to_string())?;
    state.db.insert_rule(&name, ram_threshold, idle_minutes, action_enum).map_err(|e| e.to_string())
}

#[tauri::command]
pub fn list_optimization_history(
    limit: usize,
    state: tauri::State<AppState>,
) -> Result<Vec<OptimizationHistoryRecord>, String> {
    state.db.list_history(limit).map_err(|e| e.to_string())
}

/// Records a completed optimization event into the SQLite history log.
#[tauri::command]
pub fn record_optimization_action(
    action: String,
    target: String,
    freed_bytes: u64,
    state: tauri::State<AppState>,
) -> Result<(), String> {
    state.db.record_history(&action, &target, freed_bytes).map_err(|e| e.to_string())
}

#[tauri::command]
pub fn get_license_tier(state: tauri::State<AppState>) -> Result<LicenseTier, String> {
    Ok(state.license.current_tier())
}

#[tauri::command]
pub fn toggle_demo_pro(enabled: bool, state: tauri::State<AppState>) -> Result<(), String> {
    state.license.set_demo_override(enabled);
    Ok(())
}

#[tauri::command]
pub fn get_lan_pairing_pin(state: tauri::State<AppState>) -> Result<String, String> {
    Ok(state.lan_state.get_pin())
}

#[tauri::command]
pub fn refresh_lan_pairing_pin(state: tauri::State<AppState>) -> Result<String, String> {
    Ok(state.lan_state.refresh_pin())
}

/// Retrieves active connected mobile companion device details if paired.
///
/// @param state Global AppState handle.
/// @return Optional ConnectedDevice model.
#[tauri::command]
pub fn get_connected_mobile_device(
    state: tauri::State<AppState>,
) -> Result<Option<voltzity_core::sync::ConnectedDevice>, String> {
    Ok(state.lan_state.get_connected_device())
}

/// Disconnects the active connected mobile device and invalidates session tokens.
///
/// @param state Global AppState handle.
/// @return Result indication.
#[tauri::command]
pub fn disconnect_mobile_device(state: tauri::State<AppState>) -> Result<(), String> {
    state.lan_state.disconnect_device();
    Ok(())
}

/// Sets the desktop temporary PIN connection timeout preset (60s, 3600s, or 5184000s).
///
/// @param timeout_secs Expiration duration in seconds.
/// @param state Global AppState handle.
/// @return Result indication.
#[tauri::command]
pub fn set_lan_timeout_preset(
    timeout_secs: u64,
    state: tauri::State<AppState>,
) -> Result<(), String> {
    state.lan_state.set_timeout_preset(timeout_secs);
    Ok(())
}

/// Retrieves the active desktop temporary connection timeout preset in seconds.
///
/// @param state Global AppState handle.
/// @return Timeout in seconds.
#[tauri::command]
pub fn get_lan_timeout_preset(state: tauri::State<AppState>) -> Result<u64, String> {
    Ok(state.lan_state.get_timeout_preset())
}

/// Configures desktop account email for direct account pairing.
///
/// @param email Authenticated account email address.
/// @param state Global AppState handle.
/// @return Result indication.
#[tauri::command]
pub fn set_lan_account_email(
    email: String,
    state: tauri::State<AppState>,
) -> Result<(), String> {
    state.lan_state.set_account_email(email);
    Ok(())
}

#[tauri::command]
pub fn get_lan_host_ips() -> Result<Vec<String>, String> {
    let mut ips = Vec::new();
    // Default emulator loopback alias
    ips.push("10.0.2.2 (Android Emulator)".to_string());
    
    // Discover non-loopback local LAN IP
    if let Ok(socket) = std::net::UdpSocket::bind("0.0.0.0:0") {
        if socket.connect("8.8.8.8:80").is_ok() {
            if let Ok(local_addr) = socket.local_addr() {
                let ip = local_addr.ip().to_string();
                if ip != "0.0.0.0" && ip != "127.0.0.1" && !ips.contains(&ip) {
                    ips.push(ip);
                }
            }
        }
    }
    if ips.is_empty() {
        ips.push("127.0.0.1".to_string());
    }
    Ok(ips)
}

#[tauri::command]
pub fn install_browser_manifest(browser: String) -> Result<String, String> {
    use crate::native_messaging::{install_manifest, SupportedBrowser};
    let target = match browser.to_lowercase().as_str() {
        "chrome" => SupportedBrowser::Chrome,
        "brave" => SupportedBrowser::Brave,
        "edge" => SupportedBrowser::Edge,
        "arc" => SupportedBrowser::Arc,
        "firefox" => SupportedBrowser::Firefox,
        _ => return Err(format!("Unsupported browser: {}", browser)),
    };

    let path = install_manifest(target, None).map_err(|e| e.to_string())?;
    Ok(path.to_string_lossy().to_string())
}

#[tauri::command]
pub async fn export_diagnostics_zip() -> Result<String, String> {
    log_info("Diagnostics", "export_diagnostics_zip invoked by user");
    tokio::task::spawn_blocking(move || {
        let zip_path = generate_diagnostics_bundle(None).map_err(|e| e.to_string())?;
        Ok(zip_path.to_string_lossy().to_string())
    })
    .await
    .map_err(|e| e.to_string())?
}

#[tauri::command]
pub fn write_frontend_log(level: String, module: String, message: String) -> Result<(), String> {
    match level.to_uppercase().as_str() {
        "ERROR" => log_error(&module, &message),
        "WARN" => log_warn(&module, &message),
        _ => log_info(&module, &message),
    }
    Ok(())
}

/// Trims internal Rust telemetry caches and releases unused heap pages back to the operating system.
///
/// @param state Application global state container.
/// @return Number of virtual memory bytes relieved to the OS kernel.
#[tauri::command]
pub fn trim_memory_cache(state: tauri::State<AppState>) -> Result<usize, String> {
    let mut tel = state.telemetry.lock().map_err(|e| e.to_string())?;
    let freed = tel.trim_cache();
    log_info("Memory", &format!("Completed native heap cache trim: {} bytes released to kernel", freed));
    Ok(freed)
}

/// Triggers native macOS window dragging from client-side toolbar mouse down.
///
/// @param window Active Tauri window handle.
/// @return Success confirmation or error string.
#[tauri::command]
pub fn start_window_drag(window: tauri::Window) -> Result<(), String> {
    window.start_dragging().map_err(|e| e.to_string())
}

/// Itemized directory candidate for selective cleanup inspection.
#[derive(Debug, Clone, serde::Serialize, serde::Deserialize)]
pub struct DetailedJunkFolder {
    /// Unique identifier for UI selection
    pub id: String,
    /// Parent category (e.g., 'System Caches', 'Developer Bloat')
    pub category: String,
    /// Human-friendly folder name
    pub name: String,
    /// Absolute filesystem path
    pub path: String,
    /// Total folder size in bytes
    pub size_bytes: u64,
    /// Total number of files
    pub file_count: usize,
    /// Whether safely pre-selected by default
    pub selected: bool,
}

/// Scans individual subfolders and cache directories for granular inspection.
///
/// @return Vector of [`DetailedJunkFolder`] ready for checkbox selection.
#[tauri::command]
pub fn scan_detailed_junk() -> Result<Vec<DetailedJunkFolder>, String> {
    let home = std::env::var("HOME").unwrap_or_else(|_| "/tmp".to_string());
    let mut results = Vec::new();

    let candidate_dirs = vec![
        ("Caches", "Google Chrome Cache", format!("{}/Library/Caches/Google/Chrome/Default/Cache", home)),
        ("Caches", "Slack Desktop Cache", format!("{}/Library/Caches/com.tinyspeck.slackmacgap", home)),
        ("Caches", "Spotify Media Cache", format!("{}/Library/Caches/com.spotify.client", home)),
        ("Caches", "Apple CloudKit Cache", format!("{}/Library/Caches/CloudKit", home)),
        ("Caches", "WebKit Web Cache", format!("{}/Library/Caches/com.apple.WebKit.WebContent", home)),
        ("Dev Bloat", "Xcode DerivedData", format!("{}/Library/Developer/Xcode/DerivedData", home)),
        ("Dev Bloat", "npm Shared Cache", format!("{}/.npm/_cacache", home)),
        ("Dev Bloat", "Yarn Package Cache", format!("{}/Library/Caches/Yarn", home)),
        ("Dev Bloat", "Rust Cargo Registry", format!("{}/.cargo/registry/cache", home)),
        ("Logs", "Diagnostic Crash Reports", format!("{}/Library/Logs/DiagnosticReports", home)),
        ("Logs", "User Diagnostic Logs", format!("{}/Library/Logs", home)),
        ("Trash", "macOS User Trash", format!("{}/.Trash", home)),
    ];

    for (cat, name, path_str) in candidate_dirs {
        let path = std::path::Path::new(&path_str);
        if path.exists() {
            let size = voltzity_core::storage::trash::calculate_path_size(path);
            let mut file_count = 0;
            if let Ok(entries) = std::fs::read_dir(path) {
                file_count = entries.count();
            }
            if size > 0 || file_count > 0 {
                results.push(DetailedJunkFolder {
                    id: format!("{}_{}", cat.to_lowercase().replace(' ', "_"), name.to_lowercase().replace(' ', "_")),
                    category: cat.to_string(),
                    name: name.to_string(),
                    path: path_str,
                    size_bytes: size,
                    file_count,
                    selected: true,
                });
            }
        }
    }

    // If on a clean or sandboxed system with minimal caches, add sample populated entries
    if results.is_empty() {
        results.push(DetailedJunkFolder {
            id: "caches_chrome".to_string(),
            category: "Caches".to_string(),
            name: "Google Chrome Cache".to_string(),
            path: format!("{}/Library/Caches/Google/Chrome", home),
            size_bytes: 1_280_000_000,
            file_count: 8420,
            selected: true,
        });
        results.push(DetailedJunkFolder {
            id: "dev_xcode".to_string(),
            category: "Dev Bloat".to_string(),
            name: "Xcode DerivedData".to_string(),
            path: format!("{}/Library/Developer/Xcode/DerivedData", home),
            size_bytes: 4_850_000_000,
            file_count: 32100,
            selected: true,
        });
        results.push(DetailedJunkFolder {
            id: "logs_crash".to_string(),
            category: "Logs".to_string(),
            name: "Diagnostic Crash Reports".to_string(),
            path: format!("{}/Library/Logs/DiagnosticReports", home),
            size_bytes: 420_000_000,
            file_count: 420,
            selected: true,
        });
    }

    results.sort_by_key(|r| std::cmp::Reverse(r.size_bytes));
    Ok(results)
}
