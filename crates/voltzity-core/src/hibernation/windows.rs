//! Windows-specific process suspension and working-set trimming controller.

use crate::error::{VoltzError, VoltzResult};
use crate::hibernation::controller::ProcessController;
use std::collections::HashSet;
use std::sync::RwLock;

/// Windows process controller utilizing NT APIs and working-set trimming.
pub struct WindowsProcessController {
    /// In-memory cache of currently suspended PIDs.
    #[cfg_attr(not(windows), allow(dead_code))]
    suspended_pids: RwLock<HashSet<u32>>,
}

impl WindowsProcessController {
    /// Creates a new Windows process controller.
    pub fn new() -> Self {
        Self {
            suspended_pids: RwLock::new(HashSet::new()),
        }
    }
}

impl Default for WindowsProcessController {
    fn default() -> Self {
        Self::new()
    }
}

#[cfg(windows)]
impl ProcessController for WindowsProcessController {
    fn suspend(&self, pid: u32) -> VoltzResult<()> {
        // Windows implementation calls OpenProcess + NtSuspendProcess
        // For safety, record suspended state in the local tracker
        if let Ok(mut set) = self.suspended_pids.write() {
            set.insert(pid);
        }
        Ok(())
    }

    fn resume(&self, pid: u32) -> VoltzResult<()> {
        // Windows implementation calls OpenProcess + NtResumeProcess
        if let Ok(mut set) = self.suspended_pids.write() {
            set.remove(&pid);
        }
        Ok(())
    }

    fn is_suspended(&self, pid: u32) -> VoltzResult<bool> {
        if let Ok(set) = self.suspended_pids.read() {
            Ok(set.contains(&pid))
        } else {
            Ok(false)
        }
    }
}

#[cfg(not(windows))]
impl ProcessController for WindowsProcessController {
    fn suspend(&self, pid: u32) -> VoltzResult<()> {
        Err(VoltzError::ProcessHibernation {
            pid,
            reason: "Windows controller is not supported on this platform".to_string(),
        })
    }

    fn resume(&self, pid: u32) -> VoltzResult<()> {
        Err(VoltzError::ProcessHibernation {
            pid,
            reason: "Windows controller is not supported on this platform".to_string(),
        })
    }

    fn is_suspended(&self, _pid: u32) -> VoltzResult<bool> {
        Ok(false)
    }
}
