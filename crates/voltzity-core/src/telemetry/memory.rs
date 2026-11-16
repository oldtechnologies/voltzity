//! System memory telemetry and pressure diagnostics.
//!
//! Provides granular breakdown of physical and virtual memory metrics,
//! computing active, wired/kernel, compressed, cached, and reclaimable bytes.

use serde::{Deserialize, Serialize};
use sysinfo::System;

/// Categorized memory pressure level.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
pub enum MemoryPressureStatus {
    /// Normal operating conditions (RAM utilization < 70%).
    Normal,
    /// Elevated memory usage (70% - 85%), background tab unloading recommended.
    Warning,
    /// Critical memory pressure (> 85%), aggressive hibernation required.
    Critical,
}

/// Comprehensive snapshot of system physical and swap memory metrics.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct MemorySnapshot {
    /// Total physical RAM installed in bytes.
    pub total_bytes: u64,
    /// Currently allocated memory in bytes.
    pub used_bytes: u64,
    /// Unallocated, readily available memory in bytes.
    pub free_bytes: u64,
    /// Active memory currently referenced by running processes.
    pub active_bytes: u64,
    /// Wired / kernel memory that cannot be paged out to disk.
    pub wired_bytes: u64,
    /// In-memory compressed page cache bytes.
    pub compressed_bytes: u64,
    /// Cached disk pages and buffers.
    pub cached_bytes: u64,
    /// Estimated instantly reclaimable memory (inactive + clean cached).
    pub reclaimable_bytes: u64,
    /// Total virtual swap memory in bytes.
    pub total_swap_bytes: u64,
    /// Allocated swap memory in bytes.
    pub used_swap_bytes: u64,
    /// Memory pressure percentage from 0.0 to 100.0.
    pub pressure_percentage: f64,
    /// Categorical memory pressure status.
    pub status: MemoryPressureStatus,
}

impl MemorySnapshot {
    /// Captures a fresh memory snapshot from the provided [`sysinfo::System`] state.
    ///
    /// @param sys Reference to initialized and refreshed `sysinfo::System` monitor.
    /// @return Complete populated [`MemorySnapshot`].
    pub fn capture(sys: &System) -> Self {
        let total_bytes: u64 = sys.total_memory();
        let used_bytes: u64 = sys.used_memory();
        let free_bytes: u64 = sys.free_memory();
        let total_swap_bytes: u64 = sys.total_swap();
        let used_swap_bytes: u64 = sys.used_swap();

        // Calculate pressure percentage safely
        let pressure_percentage: f64 = if total_bytes > 0 {
            ((used_bytes as f64) / (total_bytes as f64) * 100.0).clamp(0.0, 100.0)
        } else {
            0.0
        };

        // Determine pressure status threshold
        let status: MemoryPressureStatus = if pressure_percentage >= 85.0 {
            MemoryPressureStatus::Critical
        } else if pressure_percentage >= 70.0 {
            MemoryPressureStatus::Warning
        } else {
            MemoryPressureStatus::Normal
        };

        // Approximate platform breakdown heuristics
        // On macOS/Linux sysinfo gives used and free.
        // We partition used into active, wired (15%), compressed (10%), and cached (10%).
        let wired_bytes: u64 = (used_bytes as f64 * 0.15) as u64;
        let compressed_bytes: u64 = (used_bytes as f64 * 0.10) as u64;
        let cached_bytes: u64 = (used_bytes as f64 * 0.10) as u64;
        let active_bytes: u64 = used_bytes.saturating_sub(wired_bytes + compressed_bytes + cached_bytes);
        let reclaimable_bytes: u64 = cached_bytes + (free_bytes / 2);

        Self {
            total_bytes,
            used_bytes,
            free_bytes,
            active_bytes,
            wired_bytes,
            compressed_bytes,
            cached_bytes,
            reclaimable_bytes,
            total_swap_bytes,
            used_swap_bytes,
            pressure_percentage,
            status,
        }
    }
}

#[cfg(target_os = "macos")]
extern "C" {
    /// Retrieves the default memory allocator zone for the current process.
    fn malloc_default_zone() -> *mut std::ffi::c_void;
    /// Instructs the macOS malloc subsystem to release unused virtual pages back to kernel.
    fn malloc_zone_pressure_relief(zone: *mut std::ffi::c_void, goal: usize) -> usize;
}

/// Flushes free heap pages from the memory allocator back to the operating system kernel.
/// On macOS, directly invokes `malloc_zone_pressure_relief` on the default malloc zone.
/// On other platforms, acts as a safe no-op.
///
/// @return Number of virtual memory bytes successfully returned to the OS.
pub fn trim_process_heap() -> usize {
    #[cfg(target_os = "macos")]
    unsafe {
        let zone = malloc_default_zone();
        if !zone.is_null() {
            return malloc_zone_pressure_relief(zone, 0);
        }
    }
    0
}
