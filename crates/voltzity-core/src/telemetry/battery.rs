//! Battery telemetry and health monitoring subsystem across macOS, Linux, Android, and Windows.

use serde::{Deserialize, Serialize};

/// High-level battery snapshot capturing charge level, longevity health, and thermal vitals.
#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
pub struct BatterySnapshot {
    /// Whether a physical battery is present in the machine.
    pub has_battery: bool,
    /// Current charge percentage (0 to 100).
    pub charge_percent: u32,
    /// Whether the battery is actively receiving charge from a power source.
    pub is_charging: bool,
    /// Whether the machine is connected to an external AC power adapter.
    pub is_ac_powered: bool,
    /// Total hardware charge-discharge cycle count.
    pub cycle_count: u32,
    /// Maximum capacity health percentage relative to factory design (e.g., 84%).
    pub health_percent: u32,
    /// Current battery temperature in degrees Celsius.
    pub temperature_celsius: f32,
    /// Instantaneous power draw or charge rate in Watts.
    pub power_watts: f32,
    /// Hardware battery health condition reported by OS (e.g., "Normal", "Service").
    pub condition: String,
    /// Estimated time remaining in minutes until full or empty, if available.
    pub time_remaining_minutes: Option<i32>,
    /// Original factory design capacity in milliampere-hours (mAh).
    pub design_capacity_mah: u32,
    /// Current nominal full-charge capacity in milliampere-hours (mAh).
    pub nominal_capacity_mah: u32,
}

impl Default for BatterySnapshot {
    fn default() -> Self {
        Self {
            has_battery: false,
            charge_percent: 0,
            is_charging: false,
            is_ac_powered: false,
            cycle_count: 0,
            health_percent: 0,
            temperature_celsius: 0.0,
            power_watts: 0.0,
            condition: "Unknown".to_string(),
            time_remaining_minutes: None,
            design_capacity_mah: 0,
            nominal_capacity_mah: 0,
        }
    }
}

/// Parses raw stdout outputs from macOS `ioreg` and `pmset` commands into a [`BatterySnapshot`].
///
/// @param ioreg_out Output from `ioreg -r -c AppleSmartBattery`.
/// @param pmset_out Output from `pmset -g batt`.
/// @return Structured [`BatterySnapshot`].
pub fn parse_battery_info(ioreg_out: &str, pmset_out: &str) -> BatterySnapshot {
    if ioreg_out.trim().is_empty() && pmset_out.trim().is_empty() {
        return BatterySnapshot {
            has_battery: false,
            charge_percent: 100,
            is_charging: false,
            is_ac_powered: true,
            cycle_count: 0,
            health_percent: 100,
            temperature_celsius: 0.0,
            power_watts: 0.0,
            condition: "Desktop / No Battery".to_string(),
            time_remaining_minutes: None,
            design_capacity_mah: 0,
            nominal_capacity_mah: 0,
        };
    }

    let mut snapshot = BatterySnapshot {
        has_battery: true,
        condition: "Normal".to_string(),
        ..BatterySnapshot::default()
    };

    // Check AC Power state from pmset or ioreg ExternalConnected
    if pmset_out.contains("AC Power") || ioreg_out.contains("\"ExternalConnected\" = Yes") {
        snapshot.is_ac_powered = true;
    } else if pmset_out.contains("Battery Power") || ioreg_out.contains("\"ExternalConnected\" = No") {
        snapshot.is_ac_powered = false;
    }

    // Check charging state safely (ensuring 'discharging' does not falsely match 'charging')
    let is_discharging = pmset_out.contains("discharging")
        || ioreg_out.contains("\"IsCharging\" = 0")
        || ioreg_out.contains("\"IsCharging\" = No")
        || ioreg_out.contains("\"IsCharging\"=0");

    if !snapshot.is_ac_powered || is_discharging {
        snapshot.is_charging = false;
    } else {
        snapshot.is_charging = pmset_out.contains("; charging")
            || pmset_out.contains(" charging;")
            || (pmset_out.contains("charging") && !is_discharging)
            || ioreg_out.contains("\"IsCharging\" = 1")
            || ioreg_out.contains("\"IsCharging\" = Yes")
            || ioreg_out.contains("\"IsCharging\"=1");
    }

    // Extract Cycle Count
    if let Some(val) = extract_ioreg_number(ioreg_out, "CycleCount") {
        if val >= 0 {
            snapshot.cycle_count = val as u32;
        }
    }

    // Extract Design and Nominal Capacities (supporting both top-level and nested BatteryData)
    let design_cap = extract_ioreg_number(ioreg_out, "DesignCapacity")
        .filter(|&v| v > 0)
        .unwrap_or(0) as u32;
    let nominal_cap = extract_ioreg_number(ioreg_out, "NominalChargeCapacity")
        .or_else(|| extract_ioreg_number(ioreg_out, "AppleRawMaxCapacity"))
        .or_else(|| extract_ioreg_number(ioreg_out, "FullChargeCapacity"))
        .filter(|&v| v > 0)
        .unwrap_or(0) as u32;

    snapshot.design_capacity_mah = design_cap;
    snapshot.nominal_capacity_mah = nominal_cap;

    if design_cap > 0 && nominal_cap > 0 {
        let health = ((nominal_cap as f64 / design_cap as f64) * 100.0).round() as u32;
        snapshot.health_percent = health.min(100);
    }

    // Extract Current Charge Percentage (prefer pmset OS readout, fallback to ioreg CurrentCapacity)
    if let Some(pct) = parse_pmset_percent(pmset_out) {
        snapshot.charge_percent = pct.min(100);
    } else if let Some(pct) = extract_ioreg_number(ioreg_out, "CurrentCapacity") {
        if pct >= 0 {
            snapshot.charge_percent = (pct as u32).min(100);
        }
    }

    // Extract Temperature (ioreg reports in units of 1/100th deg C e.g., 3012 = 30.12 C)
    if let Some(raw_temp) = extract_ioreg_number(ioreg_out, "Temperature") {
        snapshot.temperature_celsius = if raw_temp > 1000 {
            (raw_temp as f32) / 100.0
        } else {
            raw_temp as f32
        };
    }

    // Extract Battery Power (signed milliwatts; two's complement u64 values cast cleanly to i64)
    if let Some(raw_pwr) = extract_ioreg_number(ioreg_out, "BatteryPower") {
        let watts = (raw_pwr.saturating_abs() as f32) / 1000.0;
        snapshot.power_watts = if watts > 200.0 { watts / 1000.0 } else { watts };
    }

    snapshot
}

/// Parses `Maximum Capacity` and `Condition` from `system_profiler SPPowerDataType` output.
///
/// @param profiler_out Raw stdout from `system_profiler SPPowerDataType`.
/// @return Tuple of `(Option<health_percent>, Option<condition>)`.
pub fn parse_macos_power_profiler(profiler_out: &str) -> (Option<u32>, Option<String>) {
    let mut health = None;
    let mut condition = None;

    for line in profiler_out.lines() {
        let trimmed = line.trim();
        if let Some(rest) = trimmed.strip_prefix("Maximum Capacity:") {
            let digits: String = rest
                .trim()
                .chars()
                .take_while(|c| c.is_ascii_digit())
                .collect();
            if let Ok(pct) = digits.parse::<u32>() {
                health = Some(pct.min(100));
            }
        } else if let Some(rest) = trimmed.strip_prefix("Condition:") {
            let cond = rest.trim();
            if !cond.is_empty() {
                condition = Some(cond.to_string());
            }
        }
    }

    (health, condition)
}

/// Helper extracting an integer value for a quoted key in `ioreg` output (with or without spaces around `=`).
fn extract_ioreg_number(text: &str, key_name: &str) -> Option<i64> {
    let spaced = format!("\"{}\" = ", key_name);
    let compact = format!("\"{}\"=", key_name);

    let after_eq = if let Some(idx) = text.find(&spaced) {
        &text[idx + spaced.len()..]
    } else {
        let idx = text.find(&compact)?;
        &text[idx + compact.len()..]
    };

    let num_str: String = after_eq
        .trim_start()
        .chars()
        .take_while(|c| c.is_ascii_digit() || *c == '-')
        .collect();

    if num_str.is_empty() {
        return None;
    }

    if let Ok(signed) = num_str.parse::<i64>() {
        Some(signed)
    } else if let Ok(unsigned) = num_str.parse::<u64>() {
        // AppleSmartBattery reports negative BatteryPower as unsigned 64-bit two's complement.
        Some(unsigned as i64)
    } else {
        None
    }
}

/// Helper parsing percentage integer from `pmset -g batt` line (e.g. `33%; charging;`).
fn parse_pmset_percent(text: &str) -> Option<u32> {
    for part in text.split(';') {
        if let Some(pct_idx) = part.find('%') {
            let slice = &part[..pct_idx];
            if let Some(num_str) = slice.split_whitespace().last() {
                if let Ok(val) = num_str.parse::<u32>() {
                    return Some(val);
                }
            }
        }
    }
    None
}

/// Collects live battery telemetry using native OS facilities across macOS, Linux, Android, and Windows.
///
/// @return Live [`BatterySnapshot`].
pub fn capture_live_battery() -> BatterySnapshot {
    #[cfg(target_os = "macos")]
    {
        use std::process::Command;

        let ioreg_out = Command::new("ioreg")
            .args(["-r", "-c", "AppleSmartBattery"])
            .output()
            .map(|o| String::from_utf8_lossy(&o.stdout).to_string())
            .unwrap_or_default();

        let pmset_out = Command::new("pmset")
            .args(["-g", "batt"])
            .output()
            .map(|o| String::from_utf8_lossy(&o.stdout).to_string())
            .unwrap_or_default();

        let mut snapshot = parse_battery_info(&ioreg_out, &pmset_out);

        if snapshot.has_battery {
            let profiler_out = Command::new("system_profiler")
                .args(["SPPowerDataType"])
                .output()
                .map(|o| String::from_utf8_lossy(&o.stdout).to_string())
                .unwrap_or_default();

            let (prof_health, prof_condition) = parse_macos_power_profiler(&profiler_out);
            if let Some(h) = prof_health {
                snapshot.health_percent = h;
            }
            if let Some(c) = prof_condition {
                snapshot.condition = c;
            }
        }

        snapshot
    }

    #[cfg(any(target_os = "linux", target_os = "android"))]
    {
        capture_sysfs_battery()
    }

    #[cfg(target_os = "windows")]
    {
        capture_windows_battery()
    }

    #[cfg(not(any(
        target_os = "macos",
        target_os = "linux",
        target_os = "android",
        target_os = "windows"
    )))]
    {
        BatterySnapshot::default()
    }
}

/// Reads battery telemetry from Linux/Android `/sys/class/power_supply` sysfs nodes.
#[cfg(any(target_os = "linux", target_os = "android"))]
fn capture_sysfs_battery() -> BatterySnapshot {
    use std::fs;
    use std::path::Path;

    let candidates = [
        "/sys/class/power_supply/battery",
        "/sys/class/power_supply/BAT0",
        "/sys/class/power_supply/BAT1",
    ];

    let Some(batt_dir) = candidates.iter().map(Path::new).find(|p| p.exists()) else {
        return BatterySnapshot::default();
    };

    let read_str = |name: &str| -> Option<String> {
        fs::read_to_string(batt_dir.join(name))
            .ok()
            .map(|s| s.trim().to_string())
    };
    let read_i64 = |name: &str| -> Option<i64> { read_str(name).and_then(|s| s.parse::<i64>().ok()) };

    let status = read_str("status").unwrap_or_default();
    let is_charging = status.eq_ignore_ascii_case("Charging") || status.eq_ignore_ascii_case("Full");

    let is_ac_powered = is_charging
        || ["AC", "ADP1", "Mains", "usb"]
            .iter()
            .any(|ac| {
                fs::read_to_string(Path::new("/sys/class/power_supply").join(ac).join("online"))
                    .map(|v| v.trim() == "1")
                    .unwrap_or(false)
            });

    let charge_percent = read_i64("capacity").unwrap_or(0).clamp(0, 100) as u32;
    let cycle_count = read_i64("cycle_count").unwrap_or(0).max(0) as u32;
    let temperature_celsius = read_i64("temp").map(|t| t as f32 / 10.0).unwrap_or(0.0);

    // Sysfs charge_* are in uAh; convert to mAh by dividing by 1000.
    let design_mah = read_i64("charge_full_design")
        .map(|v| (v / 1000).max(0) as u32)
        .unwrap_or(0);
    let nominal_mah = read_i64("charge_full")
        .map(|v| (v / 1000).max(0) as u32)
        .unwrap_or(0);

    let health_percent = if design_mah > 0 && nominal_mah > 0 {
        (((nominal_mah as f64 / design_mah as f64) * 100.0).round() as u32).min(100)
    } else if let (Some(ef), Some(ed)) = (read_i64("energy_full"), read_i64("energy_full_design")) {
        if ed > 0 && ef > 0 {
            (((ef as f64 / ed as f64) * 100.0).round() as u32).min(100)
        } else {
            0
        }
    } else {
        0
    };

    let power_watts = if let Some(pw) = read_i64("power_now") {
        (pw.abs() as f32) / 1_000_000.0
    } else if let (Some(curr), Some(volt)) = (read_i64("current_now"), read_i64("voltage_now")) {
        ((curr.abs() as f64 * volt.abs() as f64) / 1_000_000_000_000.0) as f32
    } else {
        0.0
    };

    let raw_health = read_str("health").unwrap_or_else(|| "Normal".to_string());
    let condition = if raw_health.eq_ignore_ascii_case("Good") {
        "Normal".to_string()
    } else {
        raw_health
    };

    BatterySnapshot {
        has_battery: true,
        charge_percent,
        is_charging,
        is_ac_powered,
        cycle_count,
        health_percent,
        temperature_celsius,
        power_watts,
        condition,
        time_remaining_minutes: None,
        design_capacity_mah: design_mah,
        nominal_capacity_mah: nominal_mah,
    }
}

/// Reads battery telemetry on Windows via PowerShell CIM queries.
#[cfg(target_os = "windows")]
fn capture_windows_battery() -> BatterySnapshot {
    use std::process::Command;

    let script = "$b = Get-CimInstance -ClassName Win32_Battery -ErrorAction SilentlyContinue | Select-Object -First 1; \
                  if ($b) { \
                    $s = Get-CimInstance -Namespace root\\wmi -ClassName BatteryStaticData -ErrorAction SilentlyContinue | Select-Object -First 1; \
                    $f = Get-CimInstance -Namespace root\\wmi -ClassName BatteryFullChargedCapacity -ErrorAction SilentlyContinue | Select-Object -First 1; \
                    \"$($b.EstimatedChargeRemaining)|$($b.BatteryStatus)|$($s.DesignedCapacity)|$($f.FullChargedCapacity)\" \
                  }";

    let out = Command::new("powershell")
        .args(["-NoProfile", "-Command", script])
        .output()
        .map(|o| String::from_utf8_lossy(&o.stdout).trim().to_string())
        .unwrap_or_default();

    let parts: Vec<&str> = out.split('|').collect();
    if parts.len() < 2 || out.is_empty() {
        return BatterySnapshot::default();
    }

    let charge_percent = parts[0].trim().parse::<u32>().unwrap_or(0).min(100);
    let status = parts[1].trim().parse::<u32>().unwrap_or(0);
    let is_ac_powered = matches!(status, 2 | 3 | 6 | 7 | 8 | 9);
    let is_charging = matches!(status, 6 | 7 | 8 | 9);
    let design_mah = parts.get(2).and_then(|s| s.trim().parse::<u32>().ok()).unwrap_or(0);
    let nominal_mah = parts.get(3).and_then(|s| s.trim().parse::<u32>().ok()).unwrap_or(0);
    let health_percent = if design_mah > 0 && nominal_mah > 0 {
        (((nominal_mah as f64 / design_mah as f64) * 100.0).round() as u32).min(100)
    } else {
        0
    };

    BatterySnapshot {
        has_battery: true,
        charge_percent,
        is_charging,
        is_ac_powered,
        cycle_count: 0,
        health_percent,
        temperature_celsius: 0.0,
        power_watts: 0.0,
        condition: if health_percent > 0 && health_percent < 80 {
            "Service Recommended".to_string()
        } else {
            "Normal".to_string()
        },
        time_remaining_minutes: None,
        design_capacity_mah: design_mah,
        nominal_capacity_mah: nominal_mah,
    }
}
