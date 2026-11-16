//! Voltzity Mobile companion runtime library.

pub mod commands;

pub use commands::*;

/// Mobile companion application entrypoint.
#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .invoke_handler(tauri::generate_handler![
            commands::get_mobile_telemetry,
            commands::scan_mobile_duplicate_media
        ])
        .run(tauri::generate_context!())
        .expect("Error while running Voltzity Mobile companion");
}
