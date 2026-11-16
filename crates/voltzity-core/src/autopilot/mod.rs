//! Smart Auto-Pilot automation rules engine and persistence.

pub mod db;
pub mod evaluator;

pub use db::{AutoPilotAction, AutoPilotDatabase, AutoPilotRule, OptimizationHistoryRecord};
pub use evaluator::{evaluate_rules, AutoPilotTriggerEvent};
