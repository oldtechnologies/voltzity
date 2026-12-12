//! Local Wi-Fi (LAN) synchronization, pairing, and discovery.

pub mod discovery;
pub mod protocol;
pub mod server;

pub use discovery::{discover_lan_host_ips, LanServiceDescriptor};
pub use protocol::{
    generate_pairing_pin, generate_session_token, validate_pairing_pin, ConnectedDevice,
    SyncMessage, VOLTZITY_DEFAULT_PORT, VOLTZITY_MDNS_SERVICE_TYPE,
};
pub use server::{start_lan_server, start_lan_server_with_shutdown, LanServerState};
