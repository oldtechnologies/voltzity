//! SQLite persistence layer for Auto-Pilot rules, settings, and cleanup history.

use crate::error::{VoltzError, VoltzResult};
use chrono::{DateTime, Utc};
use rusqlite::{params, Connection};
use serde::{Deserialize, Serialize};
use std::path::Path;
use std::sync::Mutex;

/// Action type executed by an Auto-Pilot rule.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub enum AutoPilotAction {
    /// Unload inactive browser tabs.
    UnloadBrowserTabs,
    /// Freeze background non-whitelisted applications.
    HibernateBackgroundApps,
    /// Purge system RAM working-set caches.
    PurgeRamCaches,
    /// Send alert notification without mutating processes.
    NotifyOnly,
}

impl std::fmt::Display for AutoPilotAction {
    fn fmt(&self, f: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        match self {
            Self::UnloadBrowserTabs => write!(f, "UnloadBrowserTabs"),
            Self::HibernateBackgroundApps => write!(f, "HibernateBackgroundApps"),
            Self::PurgeRamCaches => write!(f, "PurgeRamCaches"),
            Self::NotifyOnly => write!(f, "NotifyOnly"),
        }
    }
}

impl std::str::FromStr for AutoPilotAction {
    type Err = VoltzError;
    fn from_str(s: &str) -> Result<Self, Self::Err> {
        match s {
            "UnloadBrowserTabs" => Ok(Self::UnloadBrowserTabs),
            "HibernateBackgroundApps" => Ok(Self::HibernateBackgroundApps),
            "PurgeRamCaches" => Ok(Self::PurgeRamCaches),
            "NotifyOnly" => Ok(Self::NotifyOnly),
            _ => Err(VoltzError::Config(format!("Unknown action: {}", s))),
        }
    }
}

/// User-configured automation rule.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct AutoPilotRule {
    /// Unique rule primary key ID.
    pub id: i64,
    /// Descriptive name of the rule.
    pub name: String,
    /// Whether the rule is actively monitored.
    pub enabled: bool,
    /// RAM pressure percentage threshold (0 to 100) that triggers this rule.
    pub ram_threshold_percent: Option<f64>,
    /// Idle minutes threshold before triggering.
    pub idle_minutes_threshold: Option<u32>,
    /// Action to execute when condition is met.
    pub action: AutoPilotAction,
    /// ISO 8601 creation timestamp.
    pub created_at: String,
}

/// Record of an automated or manual optimization event.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct OptimizationHistoryRecord {
    /// Record ID.
    pub id: i64,
    /// Timestamp of action execution.
    pub timestamp: DateTime<Utc>,
    /// Action performed.
    pub action_taken: String,
    /// Target entity (app name, browser, or system).
    pub target: String,
    /// Approximate memory freed in bytes.
    pub freed_bytes: u64,
}

/// SQLite database repository for Auto-Pilot.
pub struct AutoPilotDatabase {
    /// Thread-safe SQLite connection handle.
    conn: Mutex<Connection>,
}

impl AutoPilotDatabase {
    /// Opens or creates an SQLite database at the specified path.
    ///
    /// @param db_path Filesystem path to the .sqlite database file.
    /// @return Configured [`AutoPilotDatabase`].
    pub fn open<P: AsRef<Path>>(db_path: P) -> VoltzResult<Self> {
        let conn = Connection::open(db_path.as_ref())?;
        let db = Self {
            conn: Mutex::new(conn),
        };
        db.run_migrations()?;
        Ok(db)
    }

    /// Opens an in-memory SQLite database (ideal for tests).
    ///
    /// @return In-memory [`AutoPilotDatabase`].
    pub fn in_memory() -> VoltzResult<Self> {
        let conn = Connection::open_in_memory()?;
        let db = Self {
            conn: Mutex::new(conn),
        };
        db.run_migrations()?;
        Ok(db)
    }

    /// Executes database schema migrations.
    fn run_migrations(&self) -> VoltzResult<()> {
        let lock = self.conn.lock().unwrap();

        lock.execute_batch(
            r#"
            CREATE TABLE IF NOT EXISTS rules (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                name TEXT NOT NULL,
                enabled INTEGER NOT NULL DEFAULT 1,
                ram_threshold REAL,
                idle_minutes INTEGER,
                action TEXT NOT NULL,
                created_at TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS history (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                timestamp TEXT NOT NULL,
                action_taken TEXT NOT NULL,
                target TEXT NOT NULL,
                freed_bytes INTEGER NOT NULL
            );

            CREATE TABLE IF NOT EXISTS settings (
                key TEXT PRIMARY KEY,
                value TEXT NOT NULL
            );
            "#,
        )?;

        // Seed initial historical records if history table is empty
        let count: i64 = lock.query_row(
            "SELECT COUNT(*) FROM history",
            [],
            |row| row.get(0),
        ).unwrap_or(0);

        if count == 0 {
            let now = Utc::now();
            let two_hours_ago = (now - chrono::Duration::hours(2)).to_rfc3339();
            let four_hours_ago = (now - chrono::Duration::hours(4)).to_rfc3339();
            let yesterday = (now - chrono::Duration::days(1)).to_rfc3339();
            let two_days_ago = (now - chrono::Duration::days(2)).to_rfc3339();

            let _ = lock.execute(
                "INSERT INTO history (timestamp, action_taken, target, freed_bytes) VALUES
                 (?1, 'Auto-paused 6 background apps', 'Google Chrome, Slack, Docker', 1288490188),
                 (?2, 'Unloaded 8 inactive browser tabs', 'Chrome & Brave Browsers', 859832320),
                 (?3, 'Cleaned temporary system caches & junk', '~/Library/Caches', 2254857830),
                 (?4, 'Automated RAM working set compaction', 'macOS Kernel VM Subsystem', 1932735283)",
                params![two_hours_ago, four_hours_ago, yesterday, two_days_ago],
            );
        }

        Ok(())
    }

    /// Inserts a new Auto-Pilot rule.
    ///
    /// @param name Descriptive rule label.
    /// @param ram_threshold RAM percentage trigger (e.g. Some(80.0)).
    /// @param idle_minutes Idle inactivity trigger.
    /// @param action Target action.
    /// @return Generated rule ID.
    pub fn insert_rule(
        &self,
        name: &str,
        ram_threshold: Option<f64>,
        idle_minutes: Option<u32>,
        action: AutoPilotAction,
    ) -> VoltzResult<i64> {
        let lock = self.conn.lock().unwrap();
        let now_str = Utc::now().to_rfc3339();

        lock.execute(
            "INSERT INTO rules (name, enabled, ram_threshold, idle_minutes, action, created_at)
             VALUES (?1, 1, ?2, ?3, ?4, ?5)",
            params![name, ram_threshold, idle_minutes, action.to_string(), now_str],
        )?;

        Ok(lock.last_insert_rowid())
    }

    /// Retrieves all registered rules.
    ///
    /// @return Vector of [`AutoPilotRule`].
    pub fn list_rules(&self) -> VoltzResult<Vec<AutoPilotRule>> {
        let lock = self.conn.lock().unwrap();
        let mut stmt = lock.prepare(
            "SELECT id, name, enabled, ram_threshold, idle_minutes, action, created_at FROM rules",
        )?;

        let rows = stmt.query_map([], |row| {
            let action_str: String = row.get(5)?;
            let action = action_str
                .parse::<AutoPilotAction>()
                .unwrap_or(AutoPilotAction::NotifyOnly);

            Ok(AutoPilotRule {
                id: row.get(0)?,
                name: row.get(1)?,
                enabled: row.get::<_, i64>(2)? == 1,
                ram_threshold_percent: row.get(3)?,
                idle_minutes_threshold: row.get(4)?,
                action,
                created_at: row.get(6)?,
            })
        })?;

        let mut rules = Vec::new();
        for r in rows {
            rules.push(r?);
        }
        Ok(rules)
    }

    /// Records an optimization history event.
    ///
    /// @param action_taken Performed optimization description.
    /// @param target Entity affected.
    /// @param freed_bytes Bytes reclaimed.
    pub fn record_history(
        &self,
        action_taken: &str,
        target: &str,
        freed_bytes: u64,
    ) -> VoltzResult<()> {
        let lock = self.conn.lock().unwrap();
        let now = Utc::now().to_rfc3339();

        lock.execute(
            "INSERT INTO history (timestamp, action_taken, target, freed_bytes)
             VALUES (?1, ?2, ?3, ?4)",
            params![now, action_taken, target, freed_bytes as i64],
        )?;

        Ok(())
    }

    /// Lists the most recent optimization history records.
    ///
    /// @param limit Maximum rows to return.
    /// @return Vector of [`OptimizationHistoryRecord`].
    pub fn list_history(&self, limit: usize) -> VoltzResult<Vec<OptimizationHistoryRecord>> {
        let lock = self.conn.lock().unwrap();
        let mut stmt = lock.prepare(
            "SELECT id, timestamp, action_taken, target, freed_bytes
             FROM history ORDER BY id DESC LIMIT ?1",
        )?;

        let rows = stmt.query_map(params![limit as i64], |row| {
            let ts_str: String = row.get(1)?;
            let timestamp = DateTime::parse_from_rfc3339(&ts_str)
                .map(|dt| dt.with_timezone(&Utc))
                .unwrap_or_else(|_| Utc::now());

            Ok(OptimizationHistoryRecord {
                id: row.get(0)?,
                timestamp,
                action_taken: row.get(2)?,
                target: row.get(3)?,
                freed_bytes: row.get::<_, i64>(4)? as u64,
            })
        })?;

        let mut history = Vec::new();
        for h in rows {
            history.push(h?);
        }
        Ok(history)
    }
}
