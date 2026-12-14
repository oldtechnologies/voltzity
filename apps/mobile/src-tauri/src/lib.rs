//! Voltzity Mobile companion runtime library.

pub mod commands;

pub use commands::*;
use std::sync::{Arc, Mutex};
use voltzity_core::telemetry::TelemetryEngine;

/// Mobile companion application entrypoint.
#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    let mobile_state = MobileAppState {
        telemetry: Arc::new(Mutex::new(TelemetryEngine::new())),
    };

    tauri::Builder::default()
        .manage(mobile_state)
        .invoke_handler(tauri::generate_handler![
            commands::get_mobile_telemetry,
            commands::scan_mobile_duplicate_media,
            commands::get_cpu_telemetry,
            commands::get_memory_telemetry,
            commands::get_network_telemetry,
            commands::get_process_telemetry,
            commands::trim_memory_cache,
            commands::scan_detailed_junk_mobile,
            commands::trash_items,
        ])
        .run(tauri::generate_context!())
        .expect("Error while running Voltzity Mobile companion");
}
