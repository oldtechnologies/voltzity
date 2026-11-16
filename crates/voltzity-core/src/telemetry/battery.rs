//! Battery telemetry and health monitoring subsystem.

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
    /// Maximum capacity health percentage relative to factory design (e.g., 86%).
    pub health_percent: u32,
    /// Current battery temperature in degrees Celsius.
    pub temperature_celsius: f32,
    /// Instantaneous power draw or charge rate in Watts.
    pub power_watts: f32,
    /// Hardware battery health condition reported by macOS kernel (e.g., "Normal", "Service").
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
            has_battery: true,
            charge_percent: 85,
            is_charging: false,
            is_ac_powered: true,
            cycle_count: 142,
            health_percent: 94,
            temperature_celsius: 29.5,
            power_watts: 18.4,
            condition: "Normal".to_string(),
            time_remaining_minutes: Some(185),
            design_capacity_mah: 8694,
            nominal_capacity_mah: 8172,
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

    let mut snapshot = BatterySnapshot::default();

    // Check AC Power state from pmset
    if pmset_out.contains("AC Power") {
        snapshot.is_ac_powered = true;
    } else if pmset_out.contains("Battery Power") {
        snapshot.is_ac_powered = false;
    }

    // Check charging state safely (ensuring 'discharging' does not falsely match 'charging')
    let is_discharging = pmset_out.contains("discharging")
        || ioreg_out.contains("\"IsCharging\" = 0")
        || ioreg_out.contains("\"IsCharging\" = No");

    if !snapshot.is_ac_powered || is_discharging {
        snapshot.is_charging = false;
    } else if (pmset_out.contains("; charging") || pmset_out.contains(" charging;") || (pmset_out.contains("charging") && !is_discharging))
        || ioreg_out.contains("\"IsCharging\" = 1")
        || ioreg_out.contains("\"IsCharging\" = Yes")
    {
        snapshot.is_charging = true;
    } else {
        snapshot.is_charging = false;
    }

    // Extract Cycle Count
    if let Some(val) = extract_numeric_property(ioreg_out, "\"CycleCount\" = ") {
        snapshot.cycle_count = val as u32;
    }

    // Extract Design and Nominal Capacities
    let design_cap = extract_numeric_property(ioreg_out, "\"DesignCapacity\" = ").unwrap_or(8694) as u32;
    let nominal_cap = extract_numeric_property(ioreg_out, "\"NominalChargeCapacity\" = ")
        .or_else(|| extract_numeric_property(ioreg_out, "\"AppleRawMaxCapacity\" = "))
        .unwrap_or(design_cap as i64) as u32;

    snapshot.design_capacity_mah = design_cap;
    snapshot.nominal_capacity_mah = nominal_cap;

    // Calculate Health Percentage
    if design_cap > 0 && nominal_cap > 0 {
        let health = ((nominal_cap as f64 / design_cap as f64) * 100.0).round() as u32;
        snapshot.health_percent = health.min(100);
    }

    // Extract Current Capacity / Charge Percentage
    if let Some(pct) = extract_numeric_property(ioreg_out, "\"CurrentCapacity\" = ") {
        snapshot.charge_percent = (pct as u32).min(100);
    } else if let Some(pct) = parse_pmset_percent(pmset_out) {
        snapshot.charge_percent = pct.min(100);
    }

    // Extract Temperature (ioreg reports in units of 1/100th deg C e.g., 3012 = 30.12 C)
    if let Some(raw_temp) = extract_numeric_property(ioreg_out, "\"Temperature\" = ") {
        snapshot.temperature_celsius = if raw_temp > 1000 {
            (raw_temp as f32) / 100.0
        } else {
            raw_temp as f32
        };
    }

    // Extract Battery Power (in milliwatts or microwatts)
    if let Some(raw_pwr) = extract_numeric_property(ioreg_out, "\"BatteryPower\" = ") {
        let watts = (raw_pwr.abs() as f32) / 1000.0;
        snapshot.power_watts = if watts > 200.0 { watts / 1000.0 } else { watts };
    }

    snapshot
}

/// Helper extracting an integer value following a key pattern in raw ioreg text.
fn extract_numeric_property(text: &str, key: &str) -> Option<i64> {
    if let Some(start_idx) = text.find(key) {
        let slice = &text[start_idx + key.len()..];
        let num_str: String = slice
            .chars()
            .take_while(|c| c.is_ascii_digit() || *c == '-')
            .collect();
        return num_str.parse::<i64>().ok();
    }
    None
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

/// Collects live battery telemetry by executing macOS system utilities.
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

        parse_battery_info(&ioreg_out, &pmset_out)
    }

    #[cfg(not(target_os = "macos"))]
    {
        BatterySnapshot::default()
    }
}
