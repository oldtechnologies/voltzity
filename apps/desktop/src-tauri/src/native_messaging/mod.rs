//! Native Messaging subsystem for browser extension integration.

pub mod host;
pub mod installer;

pub use host::{read_native_message, run_host_loop, write_native_message, ExtensionMessage, HostMessage};
pub use installer::{install_manifest, SupportedBrowser};
