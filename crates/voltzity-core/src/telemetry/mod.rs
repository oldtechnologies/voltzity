//! Telemetry subsystem orchestrating system metrics and process tree collection.

pub mod battery;
pub mod memory;
pub mod process;

pub use battery::{capture_live_battery, parse_battery_info, BatterySnapshot};
pub use memory::{trim_process_heap, MemoryPressureStatus, MemorySnapshot};
pub use process::{
    aggregate_processes, convert_status, normalize_app_name, AppProcessGroup, ProcessExecutionState,
    ProcessItem,
};

use sysinfo::System;

/// High-level telemetry engine maintaining an efficient, on-demand [`sysinfo::System`] instance.
pub struct TelemetryEngine {
    /// Internal sysinfo monitoring handle.
    system: System,
}

impl TelemetryEngine {
    /// Creates a new, lightweight telemetry engine with minimal baseline memory footprint.
    ///
    /// @return Configured [`TelemetryEngine`] instance.
    pub fn new() -> Self {
        let mut system = System::new();
        system.refresh_memory();
        Self { system }
    }

    /// Trims internal telemetry allocations and releases freed pages back to the operating system.
    ///
    /// @return Number of bytes relieved to the kernel.
    pub fn trim_cache(&mut self) -> usize {
        self.system = System::new();
        self.system.refresh_memory();
        memory::trim_process_heap()
    }

    /// Refreshes all metrics and produces a comprehensive memory snapshot.
    ///
    /// @return Current [`MemorySnapshot`].
    pub fn get_memory_snapshot(&mut self) -> MemorySnapshot {
        self.system.refresh_memory();
        MemorySnapshot::capture(&self.system)
    }

    /// Refreshes processes and groups them into high-level application representations.
    ///
    /// @param is_protected Callback checking if a given PID and process name are protected.
    /// @return Vector of [`AppProcessGroup`].
    pub fn get_process_groups<F>(&mut self, is_protected: F) -> Vec<AppProcessGroup>
    where
        F: Fn(u32, &str) -> bool,
    {
        self.system.refresh_processes(sysinfo::ProcessesToUpdate::All, true);
        aggregate_processes(&self.system, is_protected)
    }

    /// Captures live battery telemetry, power source, health, and thermals.
    ///
    /// @return Current [`BatterySnapshot`].
    pub fn get_battery_snapshot(&self) -> BatterySnapshot {
        capture_live_battery()
    }
}

impl Default for TelemetryEngine {
    fn default() -> Self {
        Self::new()
    }
}
