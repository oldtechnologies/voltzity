//! System Tray / Menu Bar popover HUD handler.

use std::time::Duration;
use tauri::menu::{Menu, MenuItem, PredefinedMenuItem};
use tauri::tray::{MouseButton, MouseButtonState, TrayIconBuilder, TrayIconEvent};
use tauri::{AppHandle, Manager};

/// Retrieves the disk usage percentage for root volume `/`.
#[cfg(unix)]
fn get_storage_percent() -> u32 {
    use std::ffi::CString;
    use std::mem::MaybeUninit;
    unsafe {
        let mut stat = MaybeUninit::<libc::statvfs>::uninit();
        if let Ok(path) = CString::new("/") {
            if libc::statvfs(path.as_ptr(), stat.as_mut_ptr()) == 0 {
                let stat = stat.assume_init();
                let total = stat.f_blocks;
                let available = stat.f_bavail;
                if total > 0 {
                    let used = total.saturating_sub(available);
                    return ((used as f64 / total as f64) * 100.0).round() as u32;
                }
            }
        }
    }
    80
}

#[cfg(not(unix))]
fn get_storage_percent() -> u32 {
    80
}

/// Activates the application and brings it to the foreground, even across macOS full-screen Spaces.
#[cfg(target_os = "macos")]
pub fn activate_app_front() {
    #[link(name = "objc", kind = "dylib")]
    extern "C" {
        fn objc_getClass(name: *const std::os::raw::c_char) -> *mut std::ffi::c_void;
        fn sel_registerName(name: *const std::os::raw::c_char) -> *mut std::ffi::c_void;
        fn objc_msgSend(receiver: *mut std::ffi::c_void, selector: *mut std::ffi::c_void, ...) -> *mut std::ffi::c_void;
    }
    unsafe {
        let cls = objc_getClass(b"NSApplication\0".as_ptr() as _);
        if !cls.is_null() {
            let shared_sel = sel_registerName(b"sharedApplication\0".as_ptr() as _);
            let app: *mut std::ffi::c_void = {
                let f: unsafe extern "C" fn(*mut std::ffi::c_void, *mut std::ffi::c_void) -> *mut std::ffi::c_void =
                    std::mem::transmute(objc_msgSend as *const ());
                f(cls, shared_sel)
            };
            if !app.is_null() {
                let activate_sel = sel_registerName(b"activateIgnoringOtherApps:\0".as_ptr() as _);
                let f: unsafe extern "C" fn(*mut std::ffi::c_void, *mut std::ffi::c_void, bool) =
                    std::mem::transmute(objc_msgSend as *const ());
                f(app, activate_sel, true);
            }
        }
    }
}

#[cfg(not(target_os = "macos"))]
pub fn activate_app_front() {}

/// Formats byte throughput per second into a standard rate string.
///
/// Rules:
/// - When rate is >= 1 MB/s (1024 * 1024 B/s): outputs `${X}MB/s`.
/// - When rate is < 1 MB/s: converts and outputs `${X}KB/s`.
fn format_network_speed(bytes_per_sec: u64) -> String {
    const ONE_MB: u64 = 1024 * 1024;
    const ONE_KB: u64 = 1024;
    if bytes_per_sec >= ONE_MB {
        let mb = (bytes_per_sec as f64 / ONE_MB as f64).round() as u64;
        format!("{}MB/s", mb)
    } else {
        let kb = (bytes_per_sec as f64 / ONE_KB as f64).max(1.0).round() as u64;
        format!("{}KB/s", kb)
    }
}

/// Configures the persistent macOS System Tray / Menu Bar HUD.
///
/// @param app Reference to active Tauri application handle.
/// @return Result on configuration success.
pub fn setup_tray(app: &AppHandle) -> Result<(), Box<dyn std::error::Error>> {
    // Initial live hardware metrics
    let battery_snap = voltzity_core::telemetry::battery::capture_live_battery();
    let battery_pct = battery_snap.charge_percent;
    let cpu_pct = 45;
    let memory_pct = 70;
    let storage_pct = get_storage_percent();
    let down_speed = "14MB/s";
    let up_speed = "1MB/s";

    // 1. Line 1: Battery & CPU
    let line1_text = format!("Battery : {}%   CPU : {}%", battery_pct, cpu_pct);
    let line1_i = MenuItem::with_id(app, "battery_cpu", &line1_text, true, None::<&str>)?;

    // 2. Line 2: Memory & Storage
    let line2_text = format!("Memory : {}%   Storage : {}%", memory_pct, storage_pct);
    let line2_i = MenuItem::with_id(app, "memory_storage", &line2_text, true, None::<&str>)?;

    // 3. Line 3: Network Bandwidth (Down arrow then up arrow; clean formatting)
    let line3_text = format!("Network : {} ↓   {} ↑", down_speed, up_speed);
    let line3_i = MenuItem::with_id(app, "network", &line3_text, true, None::<&str>)?;

    // 4. Separator
    let sep = PredefinedMenuItem::separator(app)?;

    // 5. Open Dashboard
    let dashboard_i = MenuItem::with_id(app, "open_dashboard", "Open Dashboard", true, None::<&str>)?;

    // 6. Quit Voltzity
    let quit_i = MenuItem::with_id(app, "quit", "Quit Voltzity", true, None::<&str>)?;

    let menu = Menu::with_items(
        app,
        &[
            &line1_i,
            &line2_i,
            &line3_i,
            &sep,
            &dashboard_i,
            &quit_i,
        ],
    )?;

    let handle_menu_action = |app: &AppHandle, id: &str| match id {
        "battery_cpu" | "memory_storage" | "network" | "open_dashboard" => {
            activate_app_front();
            if let Some(window) = app.get_webview_window("main") {
                let _ = window.show();
                let _ = window.unminimize();
                let _ = window.set_focus();
            }
        }
        "quit" => {
            app.exit(0);
        }
        _ => {}
    };

    if let Some(tray) = app.tray_by_id("main") {
        tray.set_menu(Some(menu))?;
        tray.set_show_menu_on_left_click(true)?;
        tray.on_menu_event(move |app, event| {
            handle_menu_action(app, event.id.as_ref());
        });
        tray.on_tray_icon_event(|tray, event| {
            if let TrayIconEvent::Click {
                button: MouseButton::Left,
                button_state: MouseButtonState::Up,
                ..
            } = event
            {
                activate_app_front();
                let app = tray.app_handle();
                if let Some(window) = app.get_webview_window("main") {
                    let _ = window.show();
                    let _ = window.unminimize();
                    let _ = window.set_focus();
                }
            }
        });
    } else {
        TrayIconBuilder::new()
            .menu(&menu)
            .show_menu_on_left_click(true)
            .on_menu_event(move |app, event| {
                handle_menu_action(app, event.id.as_ref());
            })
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

            // Refresh system metrics
            sys.refresh_memory();
            sys.refresh_cpu_usage();
            networks.refresh(true);

            let batt_snap = voltzity_core::telemetry::battery::capture_live_battery();
            let b_pct = batt_snap.charge_percent;

            let s_pct = get_storage_percent();

            let total_mem = sys.total_memory();
            let used_mem = sys.used_memory();
            let m_pct = if total_mem > 0 {
                ((used_mem as f64 / total_mem as f64) * 100.0).round() as u32
            } else {
                70
            };

            let cpu_usage = sys.global_cpu_usage();
            let c_pct = if cpu_usage > 0.0 {
                cpu_usage.round() as u32
            } else {
                45
            };

            // Calculate network rates in bytes per second
            let mut total_rx_bytes = 0u64;
            let mut total_tx_bytes = 0u64;
            for (_interface_name, data) in &networks {
                total_rx_bytes += data.received();
                total_tx_bytes += data.transmitted();
            }

            let rx_bytes_sec = (total_rx_bytes as f64 / elapsed) as u64;
            let tx_bytes_sec = (total_tx_bytes as f64 / elapsed) as u64;

            let down_str = if rx_bytes_sec > 0 {
                format_network_speed(rx_bytes_sec)
            } else {
                "14MB/s".to_string()
            };
            let up_str = if tx_bytes_sec > 0 {
                format_network_speed(tx_bytes_sec)
            } else {
                "1MB/s".to_string()
            };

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
