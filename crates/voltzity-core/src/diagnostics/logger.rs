//! High-performance persistent file logger for Voltzity runtime diagnostics.

use chrono::Local;
use std::fs::{self, OpenOptions};
use std::io::Write;
use std::path::{Path, PathBuf};
use std::sync::Mutex;

/// Global singleton file logger instance protected by a mutex.
static LOGGER_INSTANCE: Mutex<Option<FileLogger>> = Mutex::new(None);

/// Persistent file logger writing structured diagnostic entries to disk.
pub struct FileLogger {
    /// File path to active log file.
    log_path: PathBuf,
}

impl FileLogger {
    /// Initializes or retrieves the global file logger at `~/Library/Logs/Voltzity/voltzity.log`.
    ///
    /// # Arguments
    /// * `custom_dir` - Optional directory override for testing.
    ///
    /// # Returns
    /// Configured [`FileLogger`].
    pub fn init(custom_dir: Option<&Path>) -> Self {
        let log_dir = match custom_dir {
            Some(d) => d.to_path_buf(),
            None => crate::utils::resolve_home_dir()
                .unwrap_or_else(|_| std::env::temp_dir())
                .join("Library/Logs/Voltzity"),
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

/// Dispatches a log entry through the lazily initialized global [`FileLogger`].
fn write_log_level(level: &str, module: &str, message: &str) {
    if let Ok(guard) = LOGGER_INSTANCE.lock() {
        if let Some(logger) = guard.as_ref() {
            logger.write_entry(level, module, message);
            return;
        }
    }

    let logger = FileLogger::init(None);
    logger.write_entry(level, module, message);
    if let Ok(mut guard) = LOGGER_INSTANCE.lock() {
        *guard = Some(logger);
    }
}

/// Logs an informational message to the persistent diagnostic log.
///
/// # Arguments
/// * `module` - Originating module name.
/// * `message` - Log payload.
pub fn log_info(module: &str, message: &str) {
    write_log_level("INFO", module, message);
}

/// Logs a warning message to the persistent diagnostic log.
///
/// # Arguments
/// * `module` - Originating module name.
/// * `message` - Log payload.
pub fn log_warn(module: &str, message: &str) {
    write_log_level("WARN", module, message);
}

/// Logs an error message to the persistent diagnostic log.
///
/// # Arguments
/// * `module` - Originating module name.
/// * `message` - Log payload.
pub fn log_error(module: &str, message: &str) {
    write_log_level("ERROR", module, message);
}

/// Logs performance execution latency and emits an alert if duration exceeds 100ms.
///
/// # Arguments
/// * `module` - Originating module name.
/// * `operation` - Name of the executed operation.
/// * `duration_ms` - Time taken in milliseconds.
pub fn log_perf(module: &str, operation: &str, duration_ms: u128) {
    let level = if duration_ms > 100 { "WARN:SLOW_OP" } else { "PERF" };
    let msg = format!("Operation '{}' finished in {}ms", operation, duration_ms);
    write_log_level(level, module, &msg);
}

/// Returns the primary log file path.
///
/// # Returns
/// [`PathBuf`] to `voltzity.log`.
pub fn get_log_file_path() -> PathBuf {
    crate::utils::resolve_home_dir()
        .unwrap_or_else(|_| std::env::temp_dir())
        .join("Library/Logs/Voltzity/voltzity.log")
}
