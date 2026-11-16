use voltzity_core::autopilot::{
    evaluate_rules, AutoPilotAction, AutoPilotDatabase, AutoPilotRule,
};
use voltzity_core::telemetry::memory::{MemoryPressureStatus, MemorySnapshot};
use voltzity_core::telemetry::process::{AppProcessGroup, ProcessExecutionState, ProcessItem};

#[test]
fn test_autopilot_database_crud() {
    let db = AutoPilotDatabase::in_memory().expect("Failed to initialize in-memory DB");

    let rule_id = db
        .insert_rule(
            "Auto Tab Unload on 80% RAM",
            Some(80.0),
            Some(15),
            AutoPilotAction::UnloadBrowserTabs,
        )
        .expect("Failed to insert rule");

    assert!(rule_id > 0);

    let rules = db.list_rules().expect("Failed to list rules");
    assert_eq!(rules.len(), 1);
    assert_eq!(rules[0].name, "Auto Tab Unload on 80% RAM");
    assert_eq!(rules[0].ram_threshold_percent, Some(80.0));
    assert_eq!(rules[0].action, AutoPilotAction::UnloadBrowserTabs);

    // Record optimization history
    db.record_history("Tab Discard", "Google Chrome", 524_288_000)
        .expect("Failed to record history");

    let history = db.list_history(10).expect("Failed to list history");
    assert!(!history.is_empty());
    assert_eq!(history[0].action_taken, "Tab Discard");
    assert_eq!(history[0].freed_bytes, 524_288_000);
}

#[test]
fn test_autopilot_evaluator_triggers() {
    let rule = AutoPilotRule {
        id: 1,
        name: "Hibernate on 85% RAM".to_string(),
        enabled: true,
        ram_threshold_percent: Some(85.0),
        idle_minutes_threshold: None,
        action: AutoPilotAction::HibernateBackgroundApps,
        created_at: "2026-11-16T00:00:00Z".to_string(),
    };

    let fake_snapshot = MemorySnapshot {
        total_bytes: 16_000_000_000,
        used_bytes: 14_400_000_000,
        free_bytes: 1_600_000_000,
        active_bytes: 12_000_000_000,
        wired_bytes: 2_000_000_000,
        compressed_bytes: 400_000_000,
        cached_bytes: 500_000_000,
        reclaimable_bytes: 1_000_000_000,
        total_swap_bytes: 0,
        used_swap_bytes: 0,
        pressure_percentage: 90.0, // Exceeds 85%
        status: MemoryPressureStatus::Critical,
    };

    let fake_app = AppProcessGroup {
        app_name: "HeavyGame".to_string(),
        primary_pid: 9999,
        total_memory_bytes: 2_000_000_000,
        total_cpu_percentage: 1.0,
        process_count: 1,
        processes: vec![ProcessItem {
            pid: 9999,
            parent_pid: None,
            name: "HeavyGame".to_string(),
            exe_path: None,
            memory_bytes: 2_000_000_000,
            virtual_memory_bytes: 3_000_000_000,
            cpu_percentage: 1.0,
            state: ProcessExecutionState::Idle,
            is_protected: false,
        }],
        is_hibernated: false,
        is_protected: false,
    };

    let triggers = evaluate_rules(&[rule], &fake_snapshot, &[fake_app]);
    assert_eq!(triggers.len(), 1);
    assert_eq!(triggers[0].rule_id, 1);
    assert_eq!(triggers[0].candidate_pids, vec![9999]);
}
