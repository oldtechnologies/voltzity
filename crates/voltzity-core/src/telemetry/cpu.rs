//! System CPU telemetry and per-core utilization diagnostics.
//!
//! Captures real-time aggregate CPU load (averaged across all logical cores),
//! per-core utilization and frequencies via `sysinfo`, and Apple Silicon
//! Performance/Efficiency core topology on macOS.

use serde::{Deserialize, Serialize};
use std::sync::OnceLock;
use sysinfo::System;

/// Cached static hardware CPU topology `(brand, p_cores, e_cores)`.
static CPU_TOPOLOGY_CACHE: OnceLock<(String, usize, usize)> = OnceLock::new();

/// Utilization and clock frequency snapshot for a single logical CPU core.
#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
pub struct CpuCoreSnapshot {
    /// Zero-based logical core index.
    pub id: usize,
    /// Core classification (`"Performance"`, `"Efficiency"`, or `"Standard"`).
    pub core_type: String,
    /// Instantaneous core utilization percentage from `0.0` to `100.0`.
    pub usage_percent: f32,
    /// Current core clock frequency in MHz (0 if unavailable on platform).
    pub frequency_mhz: u64,
}

/// Comprehensive snapshot of system CPU utilization and core topology.
#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
pub struct CpuSnapshot {
    /// Processor brand string (e.g. `"Apple M1 Pro"`).
    pub brand: String,
    /// Average CPU utilization across all logical cores (`0.0` to `100.0`).
    pub total_usage_percent: f32,
    /// Total number of logical cores reported by the OS.
    pub logical_core_count: usize,
    /// Number of physical cores if reported by the OS.
    pub physical_core_count: usize,
    /// Number of Performance (P) cores on heterogeneous architectures (0 if uniform).
    pub performance_core_count: usize,
    /// Number of Efficiency (E) cores on heterogeneous architectures (0 if uniform).
    pub efficiency_core_count: usize,
    /// Per-core utilization and frequency snapshots.
    pub cores: Vec<CpuCoreSnapshot>,
}

/// Queries macOS `sysctl` for a single string value without blocking or elevation.
///
/// @param key - Kernel `sysctl` MIB key name.
/// @returns Trimmed stdout string if available.
#[cfg(target_os = "macos")]
fn read_sysctl_string(key: &str) -> Option<String> {
    let output = std::process::Command::new("sysctl")
        .args(["-n", key])
        .output()
        .ok()?;
    if !output.status.success() {
        return None;
    }
    let val = String::from_utf8_lossy(&output.stdout).trim().to_string();
    if val.is_empty() {
        None
    } else {
        Some(val)
    }
}

/// Resolves static processor brand and Performance/Efficiency core counts once per process.
///
/// @param fallback_brand - Brand string reported by `sysinfo`.
/// @param logical_count - Total logical core count reported by `sysinfo`.
/// @returns Tuple `(brand, performance_core_count, efficiency_core_count)`.
fn resolve_cpu_topology(fallback_brand: &str, logical_count: usize) -> (String, usize, usize) {
    CPU_TOPOLOGY_CACHE
        .get_or_init(|| {
            #[cfg(target_os = "macos")]
            {
                let brand = read_sysctl_string("machdep.cpu.brand_string")
                    .unwrap_or_else(|| fallback_brand.to_string());
                let p_cores = read_sysctl_string("hw.perflevel0.physicalcpu")
                    .and_then(|s| s.parse::<usize>().ok())
                    .unwrap_or(0);
                let e_cores = read_sysctl_string("hw.perflevel1.physicalcpu")
                    .and_then(|s| s.parse::<usize>().ok())
                    .unwrap_or(0);

                if p_cores + e_cores == logical_count && logical_count > 0 {
                    return (brand, p_cores, e_cores);
                }
                (brand, 0, 0)
            }

            #[cfg(any(target_os = "linux", target_os = "android"))]
            {
                let _ = logical_count;
                let mut brand = if !fallback_brand.is_empty() && fallback_brand != "Unknown CPU" {
                    fallback_brand.to_string()
                } else {
                    String::new()
                };

                if brand.is_empty() {
                    if let Ok(cpuinfo) = std::fs::read_to_string("/proc/cpuinfo") {
                        for line in cpuinfo.lines() {
                            if let Some((k, v)) = line.split_once(':') {
                                let key = k.trim();
                                let val = v.trim();
                                if !val.is_empty()
                                    && matches!(key, "Hardware" | "model name" | "Processor")
                                {
                                    brand = val.to_string();
                                    break;
                                }
                            }
                        }
                    }
                }

                if brand.is_empty() {
                    for prop in ["ro.soc.model", "ro.product.board", "ro.hardware"] {
                        if let Ok(out) = std::process::Command::new("getprop").arg(prop).output() {
                            if out.status.success() {
                                let val = String::from_utf8_lossy(&out.stdout).trim().to_string();
                                if !val.is_empty() {
                                    brand = val;
                                    break;
                                }
                            }
                        }
                    }
                }

                if brand.is_empty() {
                    brand = match std::env::consts::ARCH {
                        "aarch64" => "ARM64 Processor".to_string(),
                        "x86_64" => "x86_64 Processor".to_string(),
                        arch => format!("{arch} Processor"),
                    };
                }

                (brand, 0, 0)
            }

            #[cfg(not(any(target_os = "macos", target_os = "linux", target_os = "android")))]
            {
                let _ = logical_count;
                (fallback_brand.to_string(), 0, 0)
            }
        })
        .clone()
}

/// Computes the arithmetic mean CPU usage across a slice of core snapshots.
///
/// @param cores - Slice of per-core utilization snapshots.
/// @returns Average utilization clamped to `0.0..=100.0`.
pub fn compute_average_core_usage(cores: &[CpuCoreSnapshot]) -> f32 {
    if cores.is_empty() {
        return 0.0;
    }
    let sum: f32 = cores
        .iter()
        .map(|c| c.usage_percent.clamp(0.0, 100.0))
        .sum();
    (sum / cores.len() as f32).clamp(0.0, 100.0)
}

impl CpuSnapshot {
    /// Captures a live CPU utilization snapshot from a refreshed [`sysinfo::System`].
    ///
    /// @param sys - Reference to `sysinfo::System` after `refresh_cpu_usage()`.
    /// @returns Populated [`CpuSnapshot`] with per-core metrics and all-core average.
    pub fn capture(sys: &System) -> Self {
        let cpus = sys.cpus();
        let logical_core_count = cpus.len();
        let physical_core_count = sys.physical_core_count().unwrap_or(logical_core_count);
        let fallback_brand = cpus
            .first()
            .map(|c| c.brand().trim())
            .filter(|b| !b.is_empty())
            .unwrap_or("Unknown CPU");

        let (brand, performance_core_count, efficiency_core_count) =
            resolve_cpu_topology(fallback_brand, logical_core_count);

        let has_heterogeneous =
            performance_core_count > 0 && performance_core_count + efficiency_core_count == logical_core_count;

        let cores: Vec<CpuCoreSnapshot> = cpus
            .iter()
            .enumerate()
            .map(|(idx, cpu)| {
                let core_type = if has_heterogeneous {
                    if idx < performance_core_count {
                        "Performance".to_string()
                    } else {
                        "Efficiency".to_string()
                    }
                } else {
                    "Standard".to_string()
                };

                let raw_usage = cpu.cpu_usage();
                let usage_percent = if raw_usage.is_finite() {
                    raw_usage.clamp(0.0, 100.0)
                } else {
                    0.0
                };

                CpuCoreSnapshot {
                    id: idx,
                    core_type,
                    usage_percent,
                    frequency_mhz: cpu.frequency(),
                }
            })
            .collect();

        let global = sys.global_cpu_usage();
        let total_usage_percent = if global.is_finite() && !cores.is_empty() {
            global.clamp(0.0, 100.0)
        } else {
            compute_average_core_usage(&cores)
        };

        Self {
            brand,
            total_usage_percent,
            logical_core_count,
            physical_core_count,
            performance_core_count,
            efficiency_core_count,
            cores,
        }
    }
}
