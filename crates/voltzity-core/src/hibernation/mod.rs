//! Process hibernation and suspension manager.
//!
//! Exposes a high-level manager that checks whitelist security policies
//! before suspending or resuming application processes.

pub mod controller;
pub mod unix;
pub mod whitelist;
pub mod windows;

pub use controller::ProcessController;
pub use unix::UnixProcessController;
pub use whitelist::ProcessWhitelist;
pub use windows::WindowsProcessController;

use crate::error::{VoltzError, VoltzResult};
use std::sync::Arc;

/// High-level coordinator for freezing and resuming applications.
pub struct HibernationManager {
    /// Pluggable OS-specific process controller.
    controller: Arc<dyn ProcessController>,
    /// Active whitelist policy engine.
    whitelist: Arc<ProcessWhitelist>,
}

impl HibernationManager {
    /// Creates a new manager with the default OS controller and whitelist.
    pub fn new() -> Self {
        #[cfg(unix)]
        let controller: Arc<dyn ProcessController> = Arc::new(UnixProcessController::new());

        #[cfg(windows)]
        let controller: Arc<dyn ProcessController> = Arc::new(WindowsProcessController::new());

        #[cfg(not(any(unix, windows)))]
        let controller: Arc<dyn ProcessController> = Arc::new(UnixProcessController::new());

        Self {
            controller,
            whitelist: Arc::new(ProcessWhitelist::new()),
        }
    }

    /// Creates a manager with custom injected controller and whitelist (ideal for testing).
    ///
    /// @param controller Custom implementation of [`ProcessController`].
    /// @param whitelist Custom whitelist instance.
    pub fn with_controller(
        controller: Arc<dyn ProcessController>,
        whitelist: Arc<ProcessWhitelist>,
    ) -> Self {
        Self {
            controller,
            whitelist,
        }
    }

    /// Returns a reference to the whitelist manager.
    pub fn whitelist(&self) -> &Arc<ProcessWhitelist> {
        &self.whitelist
    }

    /// Freezes an individual process if it is not protected by the whitelist.
    ///
    /// @param pid Operating system process ID.
    /// @param name Executable or application display name.
    /// @return Ok(()) on successful suspension.
    /// @throws [`VoltzError::ProcessProtected`] if process is whitelisted.
    pub fn freeze_process(&self, pid: u32, name: &str) -> VoltzResult<()> {
        if self.whitelist.is_protected(pid, name) {
            return Err(VoltzError::ProcessProtected {
                pid,
                name: name.to_string(),
            });
        }
        self.controller.suspend(pid)
    }

    /// Resumes a previously frozen process.
    ///
    /// # Arguments
    /// * `pid` - Operating system process ID.
    ///
    /// # Errors
    /// Returns [`VoltzError::ProcessHibernation`] if `pid <= 1` or resumption fails.
    pub fn wake_process(&self, pid: u32) -> VoltzResult<()> {
        if pid <= 1 {
            return Err(VoltzError::ProcessHibernation {
                pid,
                reason: "Refusing to resume protected kernel or init PID (<= 1)".to_string(),
            });
        }
        self.controller.resume(pid)
    }

    /// Checks if a process is currently suspended.
    ///
    /// @param pid Operating system process ID.
    /// @return Ok(true) if suspended, Ok(false) otherwise.
    pub fn is_process_suspended(&self, pid: u32) -> VoltzResult<bool> {
        self.controller.is_suspended(pid)
    }
}

impl Default for HibernationManager {
    fn default() -> Self {
        Self::new()
    }
}
