//! Local network discovery and service announcement.

use crate::sync::protocol::{VOLTZITY_DEFAULT_PORT, VOLTZITY_MDNS_SERVICE_TYPE};
use serde::{Deserialize, Serialize};

/// Service registration descriptor advertised over mDNS.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct LanServiceDescriptor {
    /// Service name (e.g. "Voltzity-MacBook-Pro").
    pub instance_name: String,
    /// Service protocol type.
    pub service_type: String,
    /// Local listening port.
    pub port: u16,
    /// Host machine hostname or IP.
    pub host: String,
}

impl LanServiceDescriptor {
    /// Builds a new service descriptor with defaults.
    ///
    /// @param instance_name Local machine display name.
    /// @param port Local listening port.
    /// @return Configured [`LanServiceDescriptor`].
    pub fn new(instance_name: &str, port: u16) -> Self {
        Self {
            instance_name: instance_name.to_string(),
            service_type: VOLTZITY_MDNS_SERVICE_TYPE.to_string(),
            port,
            host: "0.0.0.0".to_string(),
        }
    }
}

impl Default for LanServiceDescriptor {
    fn default() -> Self {
        Self::new("Voltzity-Desktop", VOLTZITY_DEFAULT_PORT)
    }
}

/// Discovers local non-loopback IPv4 addresses available for LAN pairing.
///
/// Uses a non-connecting UDP socket probe to determine the primary outbound interface IP,
/// falling back to `127.0.0.1` if no external interface is active.
///
/// # Returns
/// Vector of local IPv4 address strings.
pub fn discover_lan_host_ips() -> Vec<String> {
    let mut ips = Vec::new();
    if let Ok(socket) = std::net::UdpSocket::bind("0.0.0.0:0") {
        if socket.connect("8.8.8.8:80").is_ok() {
            if let Ok(local_addr) = socket.local_addr() {
                let ip_str = local_addr.ip().to_string();
                if !ip_str.starts_with("127.") {
                    ips.push(ip_str);
                }
            }
        }
    }
    if ips.is_empty() {
        ips.push("127.0.0.1".to_string());
    }
    ips
}
