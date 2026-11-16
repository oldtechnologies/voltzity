//! Error definitions and result types for the Voltzity core engine.
//!
//! Provides a unified [`VoltzError`] enum covering all subsystem failures
//! including telemetry reading, process manipulation, storage cleanup,
//! SQLite transactions, and LAN synchronization.

use thiserror::Error;

/// Result alias for Voltzity operations returning [`VoltzError`].
pub type VoltzResult<T> = Result<T, VoltzError>;

/// Master error enumeration for all Voltzity subsystems.
#[derive(Debug, Error)]
pub enum VoltzError {
    /// Operating system I/O error.
    #[error("I/O error: {0}")]
    Io(#[from] std::io::Error),

    /// SQLite database query or connection failure.
    #[error("Database error: {0}")]
    Database(#[from] rusqlite::Error),

    /// JSON serialization or deserialization failure.
    #[error("JSON serialization error: {0}")]
    Json(#[from] serde_json::Error),

    /// Process hibernation or resumption failure.
    #[error("Process hibernation error: {pid} - {reason}")]
    ProcessHibernation {
        /// The target process ID.
        pid: u32,
        /// The reason for failure.
        reason: String,
    },

    /// Attempted to freeze or terminate a protected system process.
    #[error("Process {pid} ({name}) is protected by whitelist security policy")]
    ProcessProtected {
        /// The protected process ID.
        pid: u32,
        /// The name of the protected executable.
        name: String,
    },

    /// Storage analysis or path traversal failure.
    #[error("Storage analysis error on path '{path}': {reason}")]
    StorageAnalysis {
        /// Target filesystem path.
        path: String,
        /// Description of the error.
        reason: String,
    },

    /// File trash deletion failure.
    #[error("Trash operation failed for '{path}': {reason}")]
    Trash {
        /// Target path attempted to be moved to trash.
        path: String,
        /// Reason for failure.
        reason: String,
    },

    /// Network sync or pairing authentication error.
    #[error("LAN sync error: {0}")]
    Sync(String),

    /// License entitlement violation (Pro feature requested on Free tier).
    #[error("Feature '{feature}' requires an active Pro tier license")]
    LicenseRequired {
        /// Name of the locked feature.
        feature: String,
    },

    /// Configuration error or invalid input argument.
    #[error("Invalid configuration: {0}")]
    Config(String),
}
