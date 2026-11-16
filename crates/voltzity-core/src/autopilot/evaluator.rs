//! Evaluation engine executing Auto-Pilot rule triggers against live system metrics.

use crate::autopilot::db::{AutoPilotAction, AutoPilotRule};
use crate::telemetry::memory::MemorySnapshot;
use crate::telemetry::process::AppProcessGroup;
use serde::{Deserialize, Serialize};

/// Actionable trigger event produced when an Auto-Pilot condition is satisfied.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct AutoPilotTriggerEvent {
    /// ID of the triggered rule.
    pub rule_id: i64,
    /// Action to execute.
    pub action: AutoPilotAction,
    /// Explanation describing why the rule was fired.
    pub reason: String,
    /// Candidate process IDs targeted by this action.
    pub candidate_pids: Vec<u32>,
}

/// Evaluates active Auto-Pilot rules against current telemetry.
///
/// @param rules Slice of active [`AutoPilotRule`].
/// @param memory Current [`MemorySnapshot`].
/// @param apps Current active [`AppProcessGroup`] list.
/// @return Vector of [`AutoPilotTriggerEvent`] describing required actions.
pub fn evaluate_rules(
    rules: &[AutoPilotRule],
    memory: &MemorySnapshot,
    apps: &[AppProcessGroup],
) -> Vec<AutoPilotTriggerEvent> {
    let mut triggers: Vec<AutoPilotTriggerEvent> = Vec::new();

    for rule in rules {
        if !rule.enabled {
            continue;
        }

        // Check RAM threshold rule
        if let Some(threshold) = rule.ram_threshold_percent {
            if memory.pressure_percentage >= threshold {
                let candidate_pids: Vec<u32> = match rule.action {
                    AutoPilotAction::HibernateBackgroundApps => apps
                        .iter()
                        .filter(|app| !app.is_protected && !app.is_hibernated)
                        .flat_map(|app| app.processes.iter().map(|p| p.pid))
                        .collect(),
                    _ => Vec::new(),
                };

                triggers.push(AutoPilotTriggerEvent {
                    rule_id: rule.id,
                    action: rule.action.clone(),
                    reason: format!(
                        "Memory pressure ({:.1}%) exceeded rule threshold ({:.1}%)",
                        memory.pressure_percentage, threshold
                    ),
                    candidate_pids,
                });
            }
        }
    }

    triggers
}
