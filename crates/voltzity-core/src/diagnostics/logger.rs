//! High-performance persistent file logger for Voltzity runtime diagnostics.

use chrono::Local;
use std::fs::{self, OpenOptions};
use std::io::Write;
use std::path::{Path, PathBuf};
use std::sync::Mutex;

static LOGGER_INSTANCE: Mutex<Option<FileLogger>> = Mutex::new(None);

/// Persistent file logger writing rolling diagnostic entries to disk.
pub struct FileLogger {
    /// File path to active log file.
    log_path: PathBuf,
}

impl FileLogger {
    /// Initializes or retrieves the global file logger at `~/Library/Logs/Voltzity/voltzity.log`.
    ///
    /// @param custom_dir Optional directory override for testing.
    /// @return Configured [`FileLogger`].
    pub fn init(custom_dir: Option<&Path>) -> Self {
        let log_dir = match custom_dir {
            Some(d) => d.to_path_buf(),
            None => {
                let home = std::env::var_os("HOME")
                    .map(PathBuf::from)
                    .unwrap_or_else(|| PathBuf::from("/tmp"));
                home.join("Library/Logs/Voltzity")
            }
        };

        let _ = fs::create_dir_all(&log_dir);
        let log_path = log_dir.join("voltzity.log");

        Self { log_path }
    }

    /// Appends a structured line to the log file.
    ///
    /// @param level Severity level (INFO, WARN, ERROR, PERF).
    /// @param module Source module or component name.
    /// @param message Log message content.
    pub fn write_entry(&self, level: &str, module: &str, message: &str) {
        let timestamp = Local::now().format("%Y-%m-%d %H:%M:%S%.3f");
        let formatted = format!("[{}] [{}] [{}] {}\n", timestamp, level, module, message);

        if let Ok(mut file) = OpenOptions::new().create(true).append(true).open(&self.log_path) {
            let _ = file.write_all(formatted.as_bytes());
        }
    }

    /// Returns the absolute path to the active log file.
    ///
    /// @return Path to log file.
    pub fn path(&self) -> &Path {
        &self.log_path
    }
}

/// Logs an informational message to the persistent diagnostic log.
///
/// @param module Originating module name.
/// @param message Log payload.
pub fn log_info(module: &str, message: &str) {
    if let Ok(guard) = LOGGER_INSTANCE.lock() {
        if let Some(logger) = guard.as_ref() {
            logger.write_entry("INFO", module, message);
            return;
        }
    }

    // Lazy initialization if not initialized yet
    let logger = FileLogger::init(None);
    logger.write_entry("INFO", module, message);
    if let Ok(mut guard) = LOGGER_INSTANCE.lock() {
        *guard = Some(logger);
    }
}

/// Logs a warning message to the persistent diagnostic log.
///
/// @param module Originating module name.
/// @param message Log payload.
pub fn log_warn(module: &str, message: &str) {
    if let Ok(guard) = LOGGER_INSTANCE.lock() {
        if let Some(logger) = guard.as_ref() {
            logger.write_entry("WARN", module, message);
            return;
        }
    }

    let logger = FileLogger::init(None);
    logger.write_entry("WARN", module, message);
    if let Ok(mut guard) = LOGGER_INSTANCE.lock() {
        *guard = Some(logger);
    }
}

/// Logs an error message to the persistent diagnostic log.
///
/// @param module Originating module name.
/// @param message Log payload.
pub fn log_error(module: &str, message: &str) {
    if let Ok(guard) = LOGGER_INSTANCE.lock() {
        if let Some(logger) = guard.as_ref() {
            logger.write_entry("ERROR", module, message);
            return;
        }
    }

    let logger = FileLogger::init(None);
    logger.write_entry("ERROR", module, message);
    if let Ok(mut guard) = LOGGER_INSTANCE.lock() {
        *guard = Some(logger);
    }
}

/// Logs performance execution latency and emits an alert if duration exceeds 100ms.
///
/// @param module Originating module name.
/// @param operation Name of the executed operation.
/// @param duration_ms Time taken in milliseconds.
pub fn log_perf(module: &str, operation: &str, duration_ms: u128) {
    let level = if duration_ms > 100 { "WARN:SLOW_OP" } else { "PERF" };
    let msg = format!("Operation '{}' finished in {}ms", operation, duration_ms);
    if let Ok(guard) = LOGGER_INSTANCE.lock() {
        if let Some(logger) = guard.as_ref() {
            logger.write_entry(level, module, &msg);
            return;
        }
    }

    let logger = FileLogger::init(None);
    logger.write_entry(level, module, &msg);
    if let Ok(mut guard) = LOGGER_INSTANCE.lock() {
        *guard = Some(logger);
    }
}

/// Returns the primary log file path.
///
/// @return PathBuf to voltzity.log.
pub fn get_log_file_path() -> PathBuf {
    let home = std::env::var_os("HOME")
        .map(PathBuf::from)
        .unwrap_or_else(|| PathBuf::from("/tmp"));
    home.join("Library/Logs/Voltzity/voltzity.log")
}
