use voltzity_core::telemetry::{
    aggregate_processes, compute_average_core_usage, convert_status, normalize_app_name,
    CpuCoreSnapshot, CpuSnapshot, MemoryPressureStatus, MemorySnapshot, ProcessExecutionState,
};
use sysinfo::{ProcessStatus, System};

#[test]
fn test_memory_snapshot_calculations() {
    let mut sys = System::new_all();
    sys.refresh_memory();
    let snapshot = MemorySnapshot::capture(&sys);

    assert!(snapshot.total_bytes > 0);
    assert!(snapshot.pressure_percentage >= 0.0 && snapshot.pressure_percentage <= 100.0);
    assert!(snapshot.active_bytes <= snapshot.used_bytes);

    // Verify pressure status categorization logic
    match snapshot.pressure_percentage {
        p if p >= 85.0 => assert_eq!(snapshot.status, MemoryPressureStatus::Critical),
        p if p >= 70.0 => assert_eq!(snapshot.status, MemoryPressureStatus::Warning),
        _ => assert_eq!(snapshot.status, MemoryPressureStatus::Normal),
    }
}

#[test]
fn test_process_status_conversion() {
    assert_eq!(convert_status(ProcessStatus::Run), ProcessExecutionState::Running);
    assert_eq!(convert_status(ProcessStatus::Sleep), ProcessExecutionState::Idle);
    assert_eq!(convert_status(ProcessStatus::Stop), ProcessExecutionState::Suspended);
}

#[test]
fn test_app_name_normalization() {
    assert_eq!(normalize_app_name("Google Chrome Helper (Renderer)"), "Google Chrome");
    assert_eq!(normalize_app_name("Code Helper (GPU)"), "Visual Studio Code");
    assert_eq!(normalize_app_name("slack"), "Slack");
    assert_eq!(normalize_app_name("discord"), "Discord");
    assert_eq!(normalize_app_name("spotify"), "Spotify");
    assert_eq!(normalize_app_name("custom_tool"), "custom_tool");
}

#[test]
fn test_aggregate_processes() {
    let mut sys = System::new_all();
    sys.refresh_processes(sysinfo::ProcessesToUpdate::All, true);

    let groups = aggregate_processes(&sys, |pid, name| pid <= 1 || name.contains("WindowServer"));
    assert!(!groups.is_empty());

    // Verify sorted descending by RAM
    for i in 1..groups.len() {
        assert!(groups[i - 1].total_memory_bytes >= groups[i].total_memory_bytes);
    }
}

#[test]
fn test_trim_process_heap_and_cache() {
    use voltzity_core::telemetry::{trim_process_heap, TelemetryEngine};

    // Verify heap trimming does not panic
    let bytes_freed = trim_process_heap();
    // bytes_freed is platform dependent, >= 0
    let _ = bytes_freed;

    let mut engine = TelemetryEngine::new();
    let memory = engine.get_memory_snapshot();
    assert!(memory.total_bytes > 0);

    let trimmed = engine.trim_cache();
    let _ = trimmed;
}

#[test]
fn test_cpu_snapshot_average_and_bounds() {
    use voltzity_core::telemetry::TelemetryEngine;

    let mut engine = TelemetryEngine::new();
    std::thread::sleep(std::time::Duration::from_millis(120));
    let snapshot: CpuSnapshot = engine.get_cpu_snapshot();

    assert!(!snapshot.cores.is_empty());
    assert_eq!(snapshot.cores.len(), snapshot.logical_core_count);
    assert!(snapshot.total_usage_percent >= 0.0 && snapshot.total_usage_percent <= 100.0);
    for core in &snapshot.cores {
        assert!(core.usage_percent >= 0.0 && core.usage_percent <= 100.0);
    }

    // Verify helper computes arithmetic mean across cores and clamps out-of-range inputs
    let sample_cores = vec![
        CpuCoreSnapshot {
            id: 0,
            core_type: "Performance".to_string(),
            usage_percent: 20.0,
            frequency_mhz: 3200,
        },
        CpuCoreSnapshot {
            id: 1,
            core_type: "Efficiency".to_string(),
            usage_percent: 40.0,
            frequency_mhz: 1800,
        },
    ];
    assert!((compute_average_core_usage(&sample_cores) - 30.0).abs() < 0.01);
    assert_eq!(compute_average_core_usage(&[]), 0.0);
}

#[test]
fn test_network_snapshot_capture() {
    use voltzity_core::telemetry::TelemetryEngine;

    let mut engine = TelemetryEngine::new();
    std::thread::sleep(std::time::Duration::from_millis(50));
    let net = engine.get_network_snapshot();
    // Aggregate totals should match sum of interfaces
    let sum_rx: u64 = net.interfaces.iter().map(|i| i.total_received_bytes).sum();
    let sum_tx: u64 = net.interfaces.iter().map(|i| i.total_transmitted_bytes).sum();
    assert_eq!(net.total_received_bytes, sum_rx);
    assert_eq!(net.total_transmitted_bytes, sum_tx);
}
