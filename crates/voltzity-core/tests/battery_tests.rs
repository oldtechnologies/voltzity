//! Battery telemetry unit tests.

use voltzity_core::telemetry::battery::{
    capture_live_battery, parse_battery_info, parse_macos_power_profiler,
};

#[test]
fn test_parse_battery_info_with_realistic_ioreg_and_pmset() {
    let mock_ioreg = r#"
        "MaxCapacity" = 100
        "CurrentCapacity" = 42
        "CycleCount" = 180
        "DesignCapacity" = 8694
        "NominalChargeCapacity" = 7476
        "Temperature" = 3050
        "BatteryPower" = 15200
        "IsCharging" = 1
    "#;

    let mock_pmset = r#"
        Now drawing from 'AC Power'
        -InternalBattery-0 (id=7405667)	42%; charging; (no estimate) present: true
    "#;

    let snapshot = parse_battery_info(mock_ioreg, mock_pmset);

    assert!(snapshot.has_battery);
    assert_eq!(snapshot.charge_percent, 42);
    assert!(snapshot.is_charging);
    assert!(snapshot.is_ac_powered);
    assert_eq!(snapshot.cycle_count, 180);
    assert_eq!(snapshot.design_capacity_mah, 8694);
    assert_eq!(snapshot.nominal_capacity_mah, 7476);
    // 7476 / 8694 = ~86%
    assert_eq!(snapshot.health_percent, 86);
    assert!((snapshot.temperature_celsius - 30.5).abs() < 0.1);
    assert!((snapshot.power_watts - 15.2).abs() < 0.1);
}

#[test]
fn test_parse_battery_info_desktop_or_empty() {
    let snapshot = parse_battery_info("", "");

    assert!(!snapshot.has_battery);
    assert_eq!(snapshot.charge_percent, 100);
    assert!(!snapshot.is_charging);
    assert!(snapshot.is_ac_powered);
    assert_eq!(snapshot.cycle_count, 0);
    assert_eq!(snapshot.health_percent, 100);
}

#[test]
fn test_parse_battery_info_discharging_not_charging() {
    let mock_ioreg = r#"
        "MaxCapacity" = 100
        "CurrentCapacity" = 8
        "CycleCount" = 277
        "DesignCapacity" = 8694
        "NominalChargeCapacity" = 8694
        "Temperature" = 2950
        "BatteryPower" = 18400
        "IsCharging" = 0
    "#;

    let mock_pmset = r#"
        Now drawing from 'Battery Power'
        -InternalBattery-0 (id=7405667)	8%; discharging; 0:39 remaining present: true
    "#;

    let snapshot = parse_battery_info(mock_ioreg, mock_pmset);

    assert!(snapshot.has_battery);
    assert_eq!(snapshot.charge_percent, 8);
    // Crucial regression check: discharging must NEVER evaluate to is_charging = true
    assert!(!snapshot.is_charging, "Discharging battery must not report is_charging");
    assert!(!snapshot.is_ac_powered, "Must report on battery power");
}

#[test]
fn test_capture_live_battery_does_not_panic() {
    let snapshot = capture_live_battery();
    // Live call should return bounded valid numbers
    assert!(snapshot.charge_percent <= 100);
    assert!(snapshot.health_percent <= 100);
}

#[test]
fn test_parse_nested_battery_data_and_twos_complement_power() {
    let mock_ioreg = r#"
        "CycleCount" = 284
        "BatteryData" = {"CurrentCapacity"=13,"AppleRawMaxCapacity"=7201,"DesignCapacity"=8694,"NominalChargeCapacity"=7445,"BatteryPower"=18446744073709537636}
    "#;
    let mock_pmset = "Now drawing from 'Battery Power'\n -InternalBattery-0 (id=7405667)\t13%; discharging; 0:42 remaining present: true";

    let snapshot = parse_battery_info(mock_ioreg, mock_pmset);
    assert!(snapshot.has_battery);
    assert_eq!(snapshot.charge_percent, 13);
    assert_eq!(snapshot.cycle_count, 284);
    assert_eq!(snapshot.design_capacity_mah, 8694);
    assert_eq!(snapshot.nominal_capacity_mah, 7445);
    assert_eq!(snapshot.health_percent, 86);
    assert!((snapshot.power_watts - 13.98).abs() < 0.05);
}

#[test]
fn test_parse_macos_power_profiler_health_and_condition() {
    let mock_profiler = r#"
      Health Information:
          Cycle Count: 284
          Condition: Normal
          Maximum Capacity: 84%
    "#;
    let (health, cond) = parse_macos_power_profiler(mock_profiler);
    assert_eq!(health, Some(84));
    assert_eq!(cond.as_deref(), Some("Normal"));
}
