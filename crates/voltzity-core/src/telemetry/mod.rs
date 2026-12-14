//! Telemetry subsystem orchestrating system metrics and process tree collection.

pub mod battery;
pub mod cpu;
pub mod memory;
pub mod network;
pub mod process;

pub use battery::{capture_live_battery, parse_battery_info, BatterySnapshot};
pub use cpu::{compute_average_core_usage, CpuCoreSnapshot, CpuSnapshot};
pub use memory::{trim_process_heap, MemoryPressureStatus, MemorySnapshot};
pub use network::{NetworkInterfaceSnapshot, NetworkSnapshot};
pub use process::{
    aggregate_processes, convert_status, normalize_app_name, AppProcessGroup, ProcessExecutionState,
    ProcessItem,
};

use std::time::Instant;
use sysinfo::{Networks, System};

/// High-level telemetry engine maintaining an efficient, on-demand [`sysinfo::System`] instance.
pub struct TelemetryEngine {
    /// Internal sysinfo monitoring handle.
    system: System,
    /// Internal network interface monitoring handle.
    networks: Networks,
    /// Timestamp of the last network throughput sample.
    last_network_check: Instant,
}

impl TelemetryEngine {
    /// Creates a new, lightweight telemetry engine with minimal baseline memory footprint.
    ///
    /// @return Configured [`TelemetryEngine`] instance.
    pub fn new() -> Self {
        let mut system = System::new();
        system.refresh_memory();
        system.refresh_cpu_usage();
        let networks = Networks::new_with_refreshed_list();
        Self {
            system,
            networks,
            last_network_check: Instant::now(),
        }
    }

    /// Trims internal telemetry allocations and releases freed pages back to the operating system.
    ///
    /// @return Number of bytes relieved to the kernel.
    pub fn trim_cache(&mut self) -> usize {
        self.system = System::new();
        self.system.refresh_memory();
        self.system.refresh_cpu_usage();
        self.networks = Networks::new_with_refreshed_list();
        self.last_network_check = Instant::now();
        memory::trim_process_heap()
    }

    /// Refreshes all metrics and produces a comprehensive memory snapshot.
    ///
    /// @return Current [`MemorySnapshot`].
    pub fn get_memory_snapshot(&mut self) -> MemorySnapshot {
        self.system.refresh_memory();
        MemorySnapshot::capture(&self.system)
    }

    /// Refreshes CPU counters and produces a live all-core average and per-core snapshot.
    ///
    /// @return Current [`CpuSnapshot`].
    pub fn get_cpu_snapshot(&mut self) -> CpuSnapshot {
        self.system.refresh_cpu_usage();
        CpuSnapshot::capture(&self.system)
    }

    /// Refreshes network interface counters and produces a live throughput snapshot.
    ///
    /// @return Current [`NetworkSnapshot`].
    pub fn get_network_snapshot(&mut self) -> NetworkSnapshot {
        let elapsed = self.last_network_check.elapsed().as_secs_f64();
        self.last_network_check = Instant::now();
        self.networks.refresh(true);
        NetworkSnapshot::capture(&self.networks, elapsed)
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
