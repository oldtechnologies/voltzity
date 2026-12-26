//! System diagnostics aggregation and diagnostic bundle archive generator.

pub mod logger;

pub use logger::{get_log_file_path, log_error, log_info, log_perf, log_warn, FileLogger};

use crate::error::{VoltzError, VoltzResult};
use crate::telemetry::{capture_live_battery, TelemetryEngine};
use chrono::Local;
use std::fs;
use std::path::{Path, PathBuf};
#[cfg(target_os = "macos")]
use std::process::Command;

/// Gathers comprehensive system diagnostics, telemetry, and log files,
/// and compresses them into a single ZIP archive saved inside `~/Downloads/`.
///
/// # Arguments
/// * `home_override` - Optional home directory path for test isolation.
///
/// # Returns
/// Path to generated diagnostic ZIP archive.
///
/// # Errors
/// Returns [`VoltzError`] if directory creation, file writing, or archive generation fails.
pub fn generate_diagnostics_bundle(home_override: Option<&Path>) -> VoltzResult<PathBuf> {
    log_info("Diagnostics", "Beginning diagnostics bundle collection");

    let home = match home_override {
        Some(p) => p.to_path_buf(),
        None => crate::utils::resolve_home_dir()?,
    };

    let downloads_dir = home.join("Downloads");
    fs::create_dir_all(&downloads_dir)?;

    let timestamp = Local::now().format("%Y%m%d_%H%M%S");
    let bundle_name = format!("Voltzity_Diagnostics_{}", timestamp);
    let temp_staging_dir = home.join("Library/Caches/Voltzity/staging").join(&bundle_name);
    fs::create_dir_all(&temp_staging_dir)?;

    // 1. Gather System Hardware & OS Details
    let mut tele = TelemetryEngine::new();
    let mem_snapshot = tele.get_memory_snapshot();
    let battery_snapshot = capture_live_battery();

    let os_name = sysinfo::System::name().unwrap_or_else(|| "macOS".to_string());
    let kernel_ver = sysinfo::System::kernel_version().unwrap_or_else(|| "Unknown".to_string());
    let os_ver = sysinfo::System::os_version().unwrap_or_else(|| "Unknown".to_string());
    let host_name = sysinfo::System::host_name().unwrap_or_else(|| "localhost".to_string());

    let sys_report = format!(
        "====================================================\n\
         VOLTZITY SYSTEM DIAGNOSTICS REPORT\n\
         Generated: {}\n\
         ====================================================\n\n\
         [OPERATING SYSTEM]\n\
         OS Name: {}\n\
         OS Version: {}\n\
         Kernel: {}\n\
         Host: {}\n\n\
         [MEMORY & CPU]\n\
         Total Memory: {} bytes ({} GB)\n\
         Used Memory: {} bytes ({} GB)\n\
         Memory Pressure: {}%\n\n\
         [BATTERY & POWER]\n\
         Battery Present: {}\n\
         Current Charge: {}%\n\
         Charging: {}\n\
         AC Connected: {}\n\
         Cycle Count: {}\n\
         Health Capacity: {}%\n\
         Temperature: {:.1}°C\n\
         Power Draw: {:.1}W\n\
         Condition: {}\n",
        Local::now().to_rfc3339(),
        os_name,
        os_ver,
        kernel_ver,
        host_name,
        mem_snapshot.total_bytes,
        (mem_snapshot.total_bytes as f64 / 1024.0 / 1024.0 / 1024.0).round(),
        mem_snapshot.used_bytes,
        (mem_snapshot.used_bytes as f64 / 1024.0 / 1024.0 / 1024.0).round(),
        mem_snapshot.pressure_percentage,
        battery_snapshot.has_battery,
        battery_snapshot.charge_percent,
        battery_snapshot.is_charging,
        battery_snapshot.is_ac_powered,
        battery_snapshot.cycle_count,
        battery_snapshot.health_percent,
        battery_snapshot.temperature_celsius,
        battery_snapshot.power_watts,
        battery_snapshot.condition
    );

    fs::write(temp_staging_dir.join("system_report.txt"), sys_report)?;

    // 2. Write JSON Snapshots
    if let Ok(mem_json) = serde_json::to_string_pretty(&mem_snapshot) {
        fs::write(temp_staging_dir.join("memory_telemetry.json"), mem_json)?;
    }
    if let Ok(batt_json) = serde_json::to_string_pretty(&battery_snapshot) {
        fs::write(temp_staging_dir.join("battery_telemetry.json"), batt_json)?;
    }

    // 3. Collect Runtime Logs
    let log_file = get_log_file_path();
    if log_file.exists() {
        let _ = fs::copy(&log_file, temp_staging_dir.join("voltzity.log"));
    } else {
        fs::write(temp_staging_dir.join("voltzity.log"), "Log file initialized empty.")?;
    }

    let frontend_log = home.join("Library/Logs/Voltzity/frontend.log");
    if frontend_log.exists() {
        let _ = fs::copy(&frontend_log, temp_staging_dir.join("frontend.log"));
    }

    // 4. Create ZIP archive in Downloads
    #[cfg(target_os = "macos")]
    {
        let zip_filename = format!("{}.zip", bundle_name);
        let output_zip_path = downloads_dir.join(&zip_filename);
        let status = Command::new("/usr/bin/zip")
            .args(["-r", "-q"])
            .arg(&output_zip_path)
            .arg(".")
            .current_dir(&temp_staging_dir)
            .status();

        match status {
            Ok(exit) if exit.success() => {}
            Ok(exit) => {
                let _ = fs::remove_dir_all(&temp_staging_dir);
                log_error(
                    "Diagnostics",
                    &format!("/usr/bin/zip exited with non-zero status: {}", exit),
                );
                return Err(VoltzError::Io(std::io::Error::other(format!(
                    "Diagnostics zip exited with status: {}",
                    exit
                ))));
            }
            Err(e) => {
                let _ = fs::remove_dir_all(&temp_staging_dir);
                log_error("Diagnostics", &format!("Failed to spawn /usr/bin/zip: {}", e));
                return Err(VoltzError::Io(std::io::Error::other(format!(
                    "Failed to create diagnostics zip: {}",
                    e
                ))));
            }
        }

        // Clean up staging directory
        let _ = fs::remove_dir_all(&temp_staging_dir);

        log_info(
            "Diagnostics",
            &format!("Successfully created diagnostics archive at {:?}", output_zip_path),
        );

        Ok(output_zip_path)
    }

    #[cfg(not(target_os = "macos"))]
    {
        let _ = (downloads_dir, bundle_name);
        let _ = fs::remove_dir_all(&temp_staging_dir);
        Err(VoltzError::Config(
            "Diagnostics archive creation is only supported on macOS".to_string(),
        ))
    }
}
