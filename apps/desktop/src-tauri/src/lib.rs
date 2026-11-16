//! Voltzity Desktop main Tauri runtime library.

pub mod commands;
pub mod native_messaging;
pub mod tray;

use commands::*;
use std::sync::Arc;
use tauri::Manager;
use voltzity_core::autopilot::AutoPilotDatabase;
use voltzity_core::hibernation::HibernationManager;
use voltzity_core::license::LicenseManager;
use voltzity_core::sync::{start_lan_server, LanServerState};
use voltzity_core::telemetry::TelemetryEngine;

/// Boots and runs the Tauri desktop application.
pub fn run() {
    let lan_state = Arc::new(LanServerState::new());
    let lan_state_clone = Arc::clone(&lan_state);

    // Spawn LAN server in background
    tauri::async_runtime::spawn(async move {
        let _ = start_lan_server(None, lan_state_clone).await;
    });

    let app_state = AppState {
        telemetry: std::sync::Mutex::new(TelemetryEngine::new()),
        hibernation: HibernationManager::new(),
        db: AutoPilotDatabase::in_memory().expect("Failed to initialize database"),
        license: LicenseManager::new(),
        lan_state,
    };

    tauri::Builder::default()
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
        ])
        .build(tauri::generate_context!())
        .expect("Error while building Voltzity Desktop application")
        .run(|app, event| {
            if let tauri::RunEvent::Reopen { has_visible_windows, .. } = event {
                if !has_visible_windows {
                    if let Some(window) = app.get_webview_window("main") {
                        let _ = window.show();
                        let _ = window.unminimize();
                        let _ = window.set_focus();
                    }
                }
            }
        });
}
