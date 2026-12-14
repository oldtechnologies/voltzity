//! System network interface telemetry and throughput diagnostics.
//!
//! Captures real-time per-interface and aggregate RX/TX throughput (bytes/sec)
//! and cumulative transfer totals via `sysinfo::Networks`.

use serde::{Deserialize, Serialize};
use sysinfo::Networks;

/// Throughput and cumulative transfer snapshot for a single network interface.
#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
pub struct NetworkInterfaceSnapshot {
    /// Operating system interface name (e.g., `"en0"`).
    pub name: String,
    /// Instantaneous receive rate in bytes per second.
    pub rx_bytes_per_sec: u64,
    /// Instantaneous transmit rate in bytes per second.
    pub tx_bytes_per_sec: u64,
    /// Cumulative received bytes since interface initialization.
    pub total_received_bytes: u64,
    /// Cumulative transmitted bytes since interface initialization.
    pub total_transmitted_bytes: u64,
    /// Hardware MAC address reported by the OS.
    pub mac_address: String,
}

/// Aggregate network throughput snapshot across all active interfaces.
#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
pub struct NetworkSnapshot {
    /// Combined receive throughput in bytes per second.
    pub total_rx_bytes_per_sec: u64,
    /// Combined transmit throughput in bytes per second.
    pub total_tx_bytes_per_sec: u64,
    /// Combined cumulative received bytes.
    pub total_received_bytes: u64,
    /// Combined cumulative transmitted bytes.
    pub total_transmitted_bytes: u64,
    /// Per-interface breakdown sorted descending by activity.
    pub interfaces: Vec<NetworkInterfaceSnapshot>,
}

impl NetworkSnapshot {
    /// Captures a live network throughput snapshot from a refreshed [`sysinfo::Networks`].
    ///
    /// @param networks - Refreshed `sysinfo::Networks` handle.
    /// @param elapsed_secs - Elapsed seconds since the previous refresh.
    /// @returns Populated [`NetworkSnapshot`].
    pub fn capture(networks: &Networks, elapsed_secs: f64) -> Self {
        let dt = elapsed_secs.max(0.25);
        let mut total_rx_bytes_per_sec = 0u64;
        let mut total_tx_bytes_per_sec = 0u64;
        let mut total_received_bytes = 0u64;
        let mut total_transmitted_bytes = 0u64;
        let mut interfaces = Vec::new();

        for (name, data) in networks {
            let rx_rate = (data.received() as f64 / dt).round() as u64;
            let tx_rate = (data.transmitted() as f64 / dt).round() as u64;
            let total_rx = data.total_received();
            let total_tx = data.total_transmitted();

            total_rx_bytes_per_sec = total_rx_bytes_per_sec.saturating_add(rx_rate);
            total_tx_bytes_per_sec = total_tx_bytes_per_sec.saturating_add(tx_rate);
            total_received_bytes = total_received_bytes.saturating_add(total_rx);
            total_transmitted_bytes = total_transmitted_bytes.saturating_add(total_tx);

            interfaces.push(NetworkInterfaceSnapshot {
                name: name.clone(),
                rx_bytes_per_sec: rx_rate,
                tx_bytes_per_sec: tx_rate,
                total_received_bytes: total_rx,
                total_transmitted_bytes: total_tx,
                mac_address: data.mac_address().to_string(),
            });
        }

        interfaces.sort_by(|a, b| {
            let act_b = b.rx_bytes_per_sec.saturating_add(b.tx_bytes_per_sec);
            let act_a = a.rx_bytes_per_sec.saturating_add(a.tx_bytes_per_sec);
            act_b
                .cmp(&act_a)
                .then_with(|| b.total_received_bytes.cmp(&a.total_received_bytes))
        });

        Self {
            total_rx_bytes_per_sec,
            total_tx_bytes_per_sec,
            total_received_bytes,
            total_transmitted_bytes,
            interfaces,
        }
    }
}
