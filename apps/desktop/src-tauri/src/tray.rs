//! System Tray / Menu Bar popover HUD handler.

use std::time::Duration;
use tauri::menu::{Menu, MenuItem, PredefinedMenuItem};
use tauri::tray::{MouseButton, MouseButtonState, TrayIcon, TrayIconBuilder, TrayIconEvent};
use tauri::{AppHandle, Manager};

/// Shows, unminimizes, and focuses the main application window.
pub fn focus_main_window(app: &AppHandle) {
    activate_app_front();
    if let Some(window) = app.get_webview_window("main") {
        let _ = window.show();
        let _ = window.unminimize();
        let _ = window.set_focus();
    }
}

/// Activates the application and brings it to the foreground, even across macOS full-screen Spaces.
#[cfg(target_os = "macos")]
pub fn activate_app_front() {
    #[link(name = "objc", kind = "dylib")]
    extern "C" {
        fn objc_getClass(name: *const std::os::raw::c_char) -> *mut std::ffi::c_void;
        fn sel_registerName(name: *const std::os::raw::c_char) -> *mut std::ffi::c_void;
        fn objc_msgSend(
            receiver: *mut std::ffi::c_void,
            selector: *mut std::ffi::c_void,
            ...
        ) -> *mut std::ffi::c_void;
    }
    unsafe {
        let cls = objc_getClass(c"NSApplication".as_ptr());
        if !cls.is_null() {
            let shared_sel = sel_registerName(c"sharedApplication".as_ptr());
            let app: *mut std::ffi::c_void = {
                let f: unsafe extern "C" fn(
                    *mut std::ffi::c_void,
                    *mut std::ffi::c_void,
                ) -> *mut std::ffi::c_void = std::mem::transmute(objc_msgSend as *const ());
                f(cls, shared_sel)
            };
            if !app.is_null() {
                let activate_sel = sel_registerName(c"activateIgnoringOtherApps:".as_ptr());
                let f: unsafe extern "C" fn(*mut std::ffi::c_void, *mut std::ffi::c_void, bool) =
                    std::mem::transmute(objc_msgSend as *const ());
                f(app, activate_sel, true);
            }
        }
    }
}

/// No-op application activation stub on non-macOS platforms.
#[cfg(not(target_os = "macos"))]
pub fn activate_app_front() {}

/// Formats byte throughput per second into a standard rate string.
///
/// Rules:
/// - When `bytes_per_sec == 0`: outputs `"0KB/s"`.
/// - When rate is >= 1 MB/s (1024 * 1024 B/s): outputs `${X}MB/s`.
/// - When rate is < 1 MB/s: converts and outputs `${X}KB/s`.
fn format_network_speed(bytes_per_sec: u64) -> String {
    const ONE_MB: u64 = 1024 * 1024;
    const ONE_KB: u64 = 1024;
    if bytes_per_sec == 0 {
        return "0KB/s".to_string();
    }
    if bytes_per_sec >= ONE_MB {
        let mb = (bytes_per_sec as f64 / ONE_MB as f64).round() as u64;
        format!("{}MB/s", mb)
    } else {
        let kb = (bytes_per_sec as f64 / ONE_KB as f64).max(1.0).round() as u64;
        format!("{}KB/s", kb)
    }
}

/// Attaches the shared left-click handler to a [`TrayIcon`].
fn handle_tray_icon_event(tray: &TrayIcon, event: TrayIconEvent) {
    if let TrayIconEvent::Click {
        button: MouseButton::Left,
        button_state: MouseButtonState::Up,
        ..
    } = event
    {
        focus_main_window(tray.app_handle());
    }
}

/// Dispatches tray menu item selections.
fn handle_menu_action(app: &AppHandle, id: &str) {
    match id {
        "battery_cpu" | "memory_storage" | "network" | "open_dashboard" => {
            focus_main_window(app);
        }
        "quit" => {
            app.exit(0);
        }
        _ => {}
    }
}

/// Configures the persistent macOS System Tray / Menu Bar HUD.
///
/// # Arguments
/// * `app` - Reference to active Tauri application handle.
///
/// # Errors
/// Returns an error if tray menu creation or registration fails.
pub fn setup_tray(app: &AppHandle) -> Result<(), Box<dyn std::error::Error>> {
    let battery_snap = voltzity_core::telemetry::battery::capture_live_battery();
    let battery_pct = battery_snap.charge_percent;
    let storage_pct = voltzity_core::storage::get_root_disk_usage_percent();

    let mut sys = sysinfo::System::new();
    sys.refresh_memory();
    let total_mem = sys.total_memory();
    let memory_pct = if total_mem > 0 {
        ((sys.used_memory() as f64 / total_mem as f64) * 100.0).round() as u32
    } else {
        0
    };

    let line1_text = format!("Battery : {}%   CPU : 0%", battery_pct);
    let line1_i = MenuItem::with_id(app, "battery_cpu", &line1_text, true, None::<&str>)?;

    let line2_text = format!("Memory : {}%   Storage : {}%", memory_pct, storage_pct);
    let line2_i = MenuItem::with_id(app, "memory_storage", &line2_text, true, None::<&str>)?;

    let line3_text = "Network : 0KB/s ↓   0KB/s ↑".to_string();
    let line3_i = MenuItem::with_id(app, "network", &line3_text, true, None::<&str>)?;

    let sep = PredefinedMenuItem::separator(app)?;
    let dashboard_i = MenuItem::with_id(app, "open_dashboard", "Open Dashboard", true, None::<&str>)?;
    let quit_i = MenuItem::with_id(app, "quit", "Quit Voltzity", true, None::<&str>)?;

    let menu = Menu::with_items(
        app,
        &[&line1_i, &line2_i, &line3_i, &sep, &dashboard_i, &quit_i],
    )?;

    if let Some(tray) = app.tray_by_id("main") {
        tray.set_menu(Some(menu))?;
        tray.set_show_menu_on_left_click(true)?;
        tray.on_menu_event(|app, event| handle_menu_action(app, event.id.as_ref()));
        tray.on_tray_icon_event(handle_tray_icon_event);
    } else {
        TrayIconBuilder::new()
            .menu(&menu)
            .show_menu_on_left_click(true)
            .on_menu_event(|app, event| handle_menu_action(app, event.id.as_ref()))
            .on_tray_icon_event(handle_tray_icon_event)
            .build(app)?;
    }

    // Spawn lightweight background updater for live telemetry
    let line1_clone = line1_i.clone();
    let line2_clone = line2_i.clone();
    let line3_clone = line3_i.clone();
    tauri::async_runtime::spawn(async move {
        let mut sys = sysinfo::System::new();
        let mut networks = sysinfo::Networks::new_with_refreshed_list();
        let mut last_check = std::time::Instant::now();

        loop {
            tokio::time::sleep(Duration::from_secs(4)).await;

            let elapsed = last_check.elapsed().as_secs_f64().max(1.0);
            last_check = std::time::Instant::now();

            sys.refresh_memory();
            sys.refresh_cpu_usage();
            networks.refresh(true);

            let batt_snap = voltzity_core::telemetry::battery::capture_live_battery();
            let b_pct = batt_snap.charge_percent;
            let s_pct = voltzity_core::storage::get_root_disk_usage_percent();

            let total_mem = sys.total_memory();
            let used_mem = sys.used_memory();
            let m_pct = if total_mem > 0 {
                ((used_mem as f64 / total_mem as f64) * 100.0).round() as u32
            } else {
                0
            };

            let c_pct = sys.global_cpu_usage().max(0.0).round() as u32;

            let mut total_rx_bytes = 0u64;
            let mut total_tx_bytes = 0u64;
            for (_interface_name, data) in &networks {
                total_rx_bytes += data.received();
                total_tx_bytes += data.transmitted();
            }

            let rx_bytes_sec = (total_rx_bytes as f64 / elapsed) as u64;
            let tx_bytes_sec = (total_tx_bytes as f64 / elapsed) as u64;

            let down_str = format_network_speed(rx_bytes_sec);
            let up_str = format_network_speed(tx_bytes_sec);

            let new_line1 = format!("Battery : {}%   CPU : {}%", b_pct, c_pct);
            let new_line2 = format!("Memory : {}%   Storage : {}%", m_pct, s_pct);
            let new_line3 = format!("Network : {} ↓   {} ↑", down_str, up_str);

            let _ = line1_clone.set_text(new_line1);
            let _ = line2_clone.set_text(new_line2);
            let _ = line3_clone.set_text(new_line3);
        }
    });

    Ok(())
}
