//! Unix-specific process suspension and resumption using POSIX signals (SIGSTOP / SIGCONT).

use crate::error::{VoltzError, VoltzResult};
use crate::hibernation::controller::ProcessController;
use std::collections::HashSet;
use std::sync::RwLock;

/// Unix process controller operating via POSIX SIGSTOP and SIGCONT.
pub struct UnixProcessController {
    /// In-memory cache of currently suspended PIDs managed by Voltzity.
    suspended_pids: RwLock<HashSet<u32>>,
}

impl UnixProcessController {
    /// Creates a new Unix process controller.
    pub fn new() -> Self {
        Self {
            suspended_pids: RwLock::new(HashSet::new()),
        }
    }
}

impl Default for UnixProcessController {
    fn default() -> Self {
        Self::new()
    }
}

/// Validates that a `u32` PID can be safely converted to `libc::pid_t` and does not target
/// kernel/init/process-group (`pid <= 1`).
#[cfg(unix)]
fn validate_unix_pid(pid: u32) -> VoltzResult<libc::pid_t> {
    if pid <= 1 {
        return Err(VoltzError::ProcessHibernation {
            pid,
            reason: "Refusing to signal kernel or init/process-group PID (<= 1)".to_string(),
        });
    }

    libc::pid_t::try_from(pid).map_err(|_| VoltzError::ProcessHibernation {
        pid,
        reason: "PID exceeds libc::pid_t range".to_string(),
    })
}

#[cfg(unix)]
impl ProcessController for UnixProcessController {
    fn suspend(&self, pid: u32) -> VoltzResult<()> {
        let pid_t = validate_unix_pid(pid)?;
        let ret = unsafe { libc::kill(pid_t, libc::SIGSTOP) };
        if ret == 0 {
            if let Ok(mut set) = self.suspended_pids.write() {
                set.insert(pid);
            }
            Ok(())
        } else {
            let err = std::io::Error::last_os_error();
            Err(VoltzError::ProcessHibernation {
                pid,
                reason: format!("Failed to send SIGSTOP: {}", err),
            })
        }
    }

    fn resume(&self, pid: u32) -> VoltzResult<()> {
        let pid_t = validate_unix_pid(pid)?;
        let ret = unsafe { libc::kill(pid_t, libc::SIGCONT) };
        if ret == 0 {
            if let Ok(mut set) = self.suspended_pids.write() {
                set.remove(&pid);
            }
            Ok(())
        } else {
            let err = std::io::Error::last_os_error();
            Err(VoltzError::ProcessHibernation {
                pid,
                reason: format!("Failed to send SIGCONT: {}", err),
            })
        }
    }

    fn is_suspended(&self, pid: u32) -> VoltzResult<bool> {
        if let Ok(set) = self.suspended_pids.read() {
            if set.contains(&pid) {
                return Ok(true);
            }
        }
        Ok(false)
    }
}

#[cfg(not(unix))]
impl ProcessController for UnixProcessController {
    fn suspend(&self, pid: u32) -> VoltzResult<()> {
        Err(VoltzError::ProcessHibernation {
            pid,
            reason: "Unix controller unavailable on non-Unix platform".to_string(),
        })
    }

    fn resume(&self, pid: u32) -> VoltzResult<()> {
        Err(VoltzError::ProcessHibernation {
            pid,
            reason: "Unix controller unavailable on non-Unix platform".to_string(),
        })
    }

    fn is_suspended(&self, _pid: u32) -> VoltzResult<bool> {
        Ok(false)
    }
}
