//! Process tree aggregation and application resource metrics.
//!
//! Groups complex multi-process applications (such as Google Chrome, Slack,
//! Discord, and VS Code) under their top-level parent application identity,
//! calculating aggregated memory, CPU utilization, and hibernation status.

use serde::{Deserialize, Serialize};
use std::collections::HashMap;
use sysinfo::{Pid, ProcessStatus, System};

/// Execution state of a monitored process.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
pub enum ProcessExecutionState {
    /// Actively executing or ready to execute.
    Running,
    /// Sleeping in standard kernel wait state.
    Idle,
    /// Suspended via SIGSTOP or NtSuspendProcess (hibernated).
    Suspended,
    /// Process is in an unknown or terminating state.
    Unknown,
}

/// Detailed telemetry for an individual operating system process.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ProcessItem {
    /// Process identifier (PID).
    pub pid: u32,
    /// Parent process identifier (PPID).
    pub parent_pid: Option<u32>,
    /// Executable or display name.
    pub name: String,
    /// Full filesystem path to the executable binary.
    pub exe_path: Option<String>,
    /// Resident Set Size (RSS) memory in bytes.
    pub memory_bytes: u64,
    /// Virtual memory in bytes.
    pub virtual_memory_bytes: u64,
    /// Current CPU usage percentage.
    pub cpu_percentage: f32,
    /// Process execution state.
    pub state: ProcessExecutionState,
    /// Whether this process is protected by safety whitelists.
    pub is_protected: bool,
}

/// Aggregated application group containing one or more cooperating processes.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct AppProcessGroup {
    /// Canonical application identifier (e.g., "Google Chrome", "Visual Studio Code").
    pub app_name: String,
    /// Primary root or representative process ID.
    pub primary_pid: u32,
    /// Combined memory footprint across all child processes in bytes.
    pub total_memory_bytes: u64,
    /// Combined CPU consumption across all child processes.
    pub total_cpu_percentage: f32,
    /// Count of active processes in this group.
    pub process_count: usize,
    /// List of constituent process details.
    pub processes: Vec<ProcessItem>,
    /// Whether any process in this group is suspended.
    pub is_hibernated: bool,
    /// Whether this entire application is guarded against hibernation.
    pub is_protected: bool,
}

/// Helper to normalize process names and group helpers under main app.
///
/// @param raw_name Raw process name from system telemetry.
/// @return Normalized canonical application group name.
pub fn normalize_app_name(raw_name: &str) -> String {
    let lower: String = raw_name.to_lowercase();
    if lower.contains("chrome") {
        "Google Chrome".to_string()
    } else if lower.contains("firefox") {
        "Firefox".to_string()
    } else if lower.contains("brave") {
        "Brave Browser".to_string()
    } else if lower.contains("edge") {
        "Microsoft Edge".to_string()
    } else if lower.contains("arc") {
        "Arc".to_string()
    } else if lower.contains("code") || lower.contains("electron") {
        "Visual Studio Code".to_string()
    } else if lower.contains("slack") {
        "Slack".to_string()
    } else if lower.contains("discord") {
        "Discord".to_string()
    } else if lower.contains("spotify") {
        "Spotify".to_string()
    } else if lower.contains("docker") {
        "Docker Desktop".to_string()
    } else {
        // Strip trailing helper designations
        raw_name
            .replace(" Helper", "")
            .replace(" (Renderer)", "")
            .replace(" (GPU)", "")
            .replace(".exe", "")
            .trim()
            .to_string()
    }
}

/// Converts a [`sysinfo::ProcessStatus`] into our normalized [`ProcessExecutionState`].
///
/// @param status Raw status from sysinfo.
/// @return Standardized [`ProcessExecutionState`].
pub fn convert_status(status: ProcessStatus) -> ProcessExecutionState {
    match status {
        ProcessStatus::Run => ProcessExecutionState::Running,
        ProcessStatus::Sleep => ProcessExecutionState::Idle,
        ProcessStatus::Stop => ProcessExecutionState::Suspended,
        _ => ProcessExecutionState::Unknown,
    }
}

/// Aggregates all system processes into categorized application groups.
///
/// @param sys Reference to initialized `sysinfo::System` monitor.
/// @param is_protected_fn Callback to determine if a given PID and name are protected.
/// @return Vector of [`AppProcessGroup`] sorted in descending order of memory usage.
pub fn aggregate_processes<F>(sys: &System, is_protected_fn: F) -> Vec<AppProcessGroup>
where
    F: Fn(u32, &str) -> bool,
{
    let mut groups: HashMap<String, Vec<ProcessItem>> = HashMap::new();

    for (raw_pid, proc) in sys.processes() {
        let pid: u32 = raw_pid.as_u32();
        let name_str: &str = proc.name().to_str().unwrap_or("unknown");
        let parent_pid: Option<u32> = proc.parent().map(|p: Pid| p.as_u32());
        let exe_path: Option<String> = proc.exe().map(|p| p.to_string_lossy().to_string());
        let memory_bytes: u64 = proc.memory();
        let virtual_memory_bytes: u64 = proc.virtual_memory();
        let cpu_percentage: f32 = proc.cpu_usage();
        let state: ProcessExecutionState = convert_status(proc.status());
        let is_protected: bool = is_protected_fn(pid, name_str);

        let item = ProcessItem {
            pid,
            parent_pid,
            name: name_str.to_string(),
            exe_path,
            memory_bytes,
            virtual_memory_bytes,
            cpu_percentage,
            state,
            is_protected,
        };

        let group_key: String = normalize_app_name(name_str);
        groups.entry(group_key).or_default().push(item);
    }

    let mut result: Vec<AppProcessGroup> = groups
        .into_iter()
        .map(|(app_name, procs)| {
            let primary_pid: u32 = procs.first().map(|p| p.pid).unwrap_or(0);
            let total_memory_bytes: u64 = procs.iter().map(|p| p.memory_bytes).sum();
            let total_cpu_percentage: f32 = procs.iter().map(|p| p.cpu_percentage).sum();
            let process_count: usize = procs.len();
            let is_hibernated: bool = procs.iter().any(|p| p.state == ProcessExecutionState::Suspended);
            let is_protected: bool = procs.iter().any(|p| p.is_protected);

            AppProcessGroup {
                app_name,
                primary_pid,
                total_memory_bytes,
                total_cpu_percentage,
                process_count,
                processes: procs,
                is_hibernated,
                is_protected,
            }
        })
        .collect();

    // Sort descending by total RAM usage
    result.sort_by_key(|a| std::cmp::Reverse(a.total_memory_bytes));
    result
}
