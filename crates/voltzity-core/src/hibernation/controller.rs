//! Abstract interface for operating-system level process suspension and resumption.
//!
//! Enforces the Dependency Inversion Principle (DIP) so higher-level business
//! logic can control execution states without direct coupling to kernel APIs.

use crate::error::VoltzResult;

/// Contract for suspending (freezing) and resuming (waking) OS processes.
pub trait ProcessController: Send + Sync {
    /// Suspends execution of the target process, freezing all threads and stopping CPU consumption.
    ///
    /// @param pid Operating system process identifier.
    /// @return Ok(()) on success, or [`crate::error::VoltzError`] on failure.
    fn suspend(&self, pid: u32) -> VoltzResult<()>;

    /// Resumes execution of the previously suspended process, unfreezing threads.
    ///
    /// @param pid Operating system process identifier.
    /// @return Ok(()) on success, or [`crate::error::VoltzError`] on failure.
    fn resume(&self, pid: u32) -> VoltzResult<()>;

    /// Checks whether the target process is currently in a suspended/frozen state.
    ///
    /// @param pid Operating system process identifier.
    /// @return Ok(true) if suspended, Ok(false) otherwise.
    fn is_suspended(&self, pid: u32) -> VoltzResult<bool>;
}
