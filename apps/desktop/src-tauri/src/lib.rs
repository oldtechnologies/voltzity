//! Voltzity Desktop main Tauri runtime library.

pub mod commands;
pub mod native_messaging;
pub mod oauth;
pub mod tray;

use commands::*;
use std::sync::Arc;
use voltzity_core::autopilot::AutoPilotDatabase;
use voltzity_core::hibernation::HibernationManager;
use voltzity_core::license::LicenseManager;
use voltzity_core::sync::{start_lan_server, LanServerState};
use voltzity_core::telemetry::TelemetryEngine;

/// Boots and runs the Tauri desktop application.
pub fn run() {
    let hibernation = std::sync::Arc::new(HibernationManager::new());
    for pinned_app in commands::load_persisted_whitelist() {
        hibernation.whitelist().pin_app(&pinned_app);
    }

    let lan_state = Arc::new(LanServerState::with_hibernation(Arc::clone(&hibernation)));
    let lan_state_clone = Arc::clone(&lan_state);

    // Spawn LAN server in background and log startup failures instead of discarding them
    tauri::async_runtime::spawn(async move {
        if let Err(e) = start_lan_server(None, lan_state_clone).await {
            voltzity_core::diagnostics::log_error(
                "LanServer",
                &format!("Failed to start LAN sync server: {}", e),
            );
        }
    });

    let db = voltzity_core::utils::resolve_home_dir()
        .ok()
        .and_then(|home| {
            let db_dir = home.join("Library/Application Support/Voltzity");
            let _ = std::fs::create_dir_all(&db_dir);
            AutoPilotDatabase::open(db_dir.join("autopilot.sqlite")).ok()
        })
        .unwrap_or_else(|| {
            voltzity_core::diagnostics::log_warn(
                "AutoPilotDB",
                "Falling back to in-memory AutoPilot database",
            );
            AutoPilotDatabase::in_memory().expect("Failed to initialize fallback database")
        });

    let app_state = AppState {
        telemetry: std::sync::Arc::new(std::sync::Mutex::new(TelemetryEngine::new())),
        hibernation,
        db: std::sync::Arc::new(db),
        license: LicenseManager::new(),
        lan_state,
    };

    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .plugin(tauri_plugin_updater::Builder::new().build())
        .manage(app_state)
        .setup(|app| {
            tray::setup_tray(app.handle())?;
            Ok(())
        })
        .on_window_event(|window, event| match event {
            tauri::WindowEvent::CloseRequested { api, .. } => {
                // Prevent application from terminating when the red 'x' window control is clicked.
                // Keep application alive persistently in the macOS menu bar.
                api.prevent_close();
                let _ = window.hide();
            }
            tauri::WindowEvent::Focused(false) => {
                // When desktop window is blurred or sent to background, release unused memory
                let _ = voltzity_core::telemetry::trim_process_heap();
            }
            _ => {}
        })
        .invoke_handler(tauri::generate_handler![
            get_memory_telemetry,
            get_cpu_telemetry,
            get_network_telemetry,
            get_battery_telemetry,
            get_process_telemetry,
            freeze_app_process,
            wake_app_process,
            scan_storage_junk,
            scan_duplicate_files,
            scan_dev_bloat,
            scan_app_uninstaller,
            get_sunburst_data,
            trash_items,
            list_autopilot_rules,
            add_autopilot_rule,
            list_optimization_history,
            get_license_tier,
            toggle_demo_pro,
            get_lan_pairing_pin,
            refresh_lan_pairing_pin,
            get_lan_host_ips,
            get_connected_mobile_device,
            disconnect_mobile_device,
            set_lan_timeout_preset,
            get_lan_timeout_preset,
            set_lan_account_email,
            install_browser_manifest,
            export_diagnostics_zip,
            write_frontend_log,
            trim_memory_cache,
            record_optimization_action,
            start_window_drag,
            scan_detailed_junk,
            get_safety_whitelist,
            add_whitelist_app,
            remove_whitelist_app,
            check_for_updates,
            restart_application,
            oauth::oauth_loopback_sign_in,
        ])
        .build(tauri::generate_context!())
        .expect("Error while building Voltzity Desktop application")
        .run(|_app, _event| {
            #[cfg(target_os = "macos")]
            if let tauri::RunEvent::Reopen { has_visible_windows, .. } = _event {
                if !has_visible_windows {
                    tray::focus_main_window(_app);
                }
            }
        });
}
