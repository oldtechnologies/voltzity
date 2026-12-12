//! Freemium license entitlement and feature gate management.
//!
//! Provides a clean local license verification system distinguishing Free vs. Pro tiers,
//! complete with a developer/demo toggle for effortless UI testing.

use crate::error::{VoltzError, VoltzResult};
use serde::{Deserialize, Serialize};
use std::sync::RwLock;

/// Canonical Pro-only features gated by [`LicenseManager`].
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum ProFeature {
    /// Automated Auto-Pilot rules engine.
    AutopilotRules,
    /// Automated developer bloat cleanup.
    DeveloperBloatAuto,
    /// Remote LAN synchronization control.
    LanSyncRemote,
    /// Batch application uninstaller.
    BatchUninstall,
}

impl ProFeature {
    /// Parses a canonical feature key into a [`ProFeature`] if it is Pro-gated.
    pub fn parse(feature: &str) -> Option<Self> {
        match feature {
            "autopilot_rules" => Some(Self::AutopilotRules),
            "developer_bloat_auto" => Some(Self::DeveloperBloatAuto),
            "lan_sync_remote" => Some(Self::LanSyncRemote),
            "batch_uninstall" => Some(Self::BatchUninstall),
            _ => None,
        }
    }
}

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

    /// Returns the currently active effective license tier without panicking on poisoned locks.
    pub fn current_tier(&self) -> LicenseTier {
        let demo_enabled = *self
            .demo_override
            .read()
            .unwrap_or_else(|poisoned| poisoned.into_inner());
        if demo_enabled {
            return LicenseTier::Pro;
        }
        *self
            .tier
            .read()
            .unwrap_or_else(|poisoned| poisoned.into_inner())
    }

    /// Sets the developer demo override state.
    ///
    /// # Arguments
    /// * `enabled` - If `true`, elevates application to Pro tier for demo purposes.
    pub fn set_demo_override(&self, enabled: bool) {
        let mut lock = self
            .demo_override
            .write()
            .unwrap_or_else(|poisoned| poisoned.into_inner());
        *lock = enabled;
    }

    /// Checks whether a specific feature is accessible under the active license.
    ///
    /// # Arguments
    /// * `feature` - Canonical feature name identifier.
    ///
    /// # Errors
    /// Returns [`VoltzError::LicenseRequired`] if the feature is locked to Pro.
    pub fn check_feature_access(&self, feature: &str) -> VoltzResult<()> {
        if self.current_tier() == LicenseTier::Pro {
            return Ok(());
        }

        if ProFeature::parse(feature).is_some() {
            return Err(VoltzError::LicenseRequired {
                feature: feature.to_string(),
            });
        }

        Ok(())
    }
}

impl Default for LicenseManager {
    fn default() -> Self {
        Self::new()
    }
}
