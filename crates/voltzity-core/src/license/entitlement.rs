//! Freemium license entitlement and feature gate management.
//!
//! Provides a clean local license verification system distinguishing Free vs. Pro tiers,
//! complete with a developer/demo toggle for effortless UI testing.

use crate::error::{VoltzError, VoltzResult};
use serde::{Deserialize, Serialize};
use std::sync::RwLock;

/// License tier categorization.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
pub enum LicenseTier {
    /// Free tier: Manual RAM purge, manual tab discard, junk cleaner, sunburst map, tray HUD.
    Free,
    /// Pro tier: Auto-Pilot rules, Developer bloat automation, LAN remote sync, batch uninstaller.
    Pro,
}

/// Thread-safe license manager tracking current entitlement state and demo toggles.
#[derive(Debug)]
pub struct LicenseManager {
    /// Active base license tier.
    tier: RwLock<LicenseTier>,
    /// Developer demo override enabling Pro features without license key.
    demo_override: RwLock<bool>,
}

impl LicenseManager {
    /// Creates a new license manager defaulting to the Free tier.
    pub fn new() -> Self {
        Self {
            tier: RwLock::new(LicenseTier::Free),
            demo_override: RwLock::new(false),
        }
    }

    /// Returns the currently active effective license tier.
    pub fn current_tier(&self) -> LicenseTier {
        if *self.demo_override.read().unwrap() {
            return LicenseTier::Pro;
        }
        *self.tier.read().unwrap()
    }

    /// Sets the developer demo override state.
    ///
    /// @param enabled If true, elevates application to Pro tier for demo purposes.
    pub fn set_demo_override(&self, enabled: bool) {
        let mut lock = self.demo_override.write().unwrap();
        *lock = enabled;
    }

    /// Checks whether a specific feature is accessible under the active license.
    ///
    /// @param feature Canonical feature name identifier.
    /// @return Ok(()) if allowed, Err(VoltzError::LicenseRequired) if locked to Pro.
    pub fn check_feature_access(&self, feature: &str) -> VoltzResult<()> {
        let tier = self.current_tier();
        if tier == LicenseTier::Pro {
            return Ok(());
        }

        // Pro-only features
        match feature {
            "autopilot_rules" | "developer_bloat_auto" | "lan_sync_remote" | "batch_uninstall" => {
                Err(VoltzError::LicenseRequired {
                    feature: feature.to_string(),
                })
            }
            _ => Ok(()), // All other core features are available in Free tier
        }
    }
}

impl Default for LicenseManager {
    fn default() -> Self {
        Self::new()
    }
}
