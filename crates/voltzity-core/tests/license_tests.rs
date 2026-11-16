use voltzity_core::license::{LicenseManager, LicenseTier};

#[test]
fn test_license_entitlement_and_demo_override() {
    let license = LicenseManager::new();

    // Default to Free
    assert_eq!(license.current_tier(), LicenseTier::Free);

    // Free features accessible
    assert!(license.check_feature_access("manual_ram_purge").is_ok());
    assert!(license.check_feature_access("sunburst_map").is_ok());

    // Pro features locked
    assert!(license.check_feature_access("autopilot_rules").is_err());
    assert!(license.check_feature_access("developer_bloat_auto").is_err());

    // Enable developer demo toggle
    license.set_demo_override(true);
    assert_eq!(license.current_tier(), LicenseTier::Pro);

    // Now Pro features unlocked
    assert!(license.check_feature_access("autopilot_rules").is_ok());
    assert!(license.check_feature_access("developer_bloat_auto").is_ok());

    // Disable demo toggle reverts to Free
    license.set_demo_override(false);
    assert_eq!(license.current_tier(), LicenseTier::Free);
    assert!(license.check_feature_access("autopilot_rules").is_err());
}
