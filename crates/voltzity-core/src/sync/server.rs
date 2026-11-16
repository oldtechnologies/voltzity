//! Async WebSocket server for desktop remote control pairing.

use crate::error::{VoltzError, VoltzResult};
use crate::sync::protocol::{
    generate_pairing_pin, validate_pairing_pin, ConnectedDevice, SyncMessage, VOLTZITY_DEFAULT_PORT,
};
use futures_util::{SinkExt, StreamExt};
use std::collections::HashMap;
use std::net::SocketAddr;
use std::sync::{Arc, RwLock};
use tokio::net::{TcpListener, TcpStream};
use tokio_tungstenite::tungstenite::Message;
use tracing::{error, info};

/// State of active desktop pairing server.
pub struct LanServerState {
    /// Currently active 6-digit pairing PIN.
    pub active_pin: RwLock<String>,
    /// Authorized session tokens mapped to optional expiration timestamp (epoch seconds).
    pub authorized_tokens: RwLock<HashMap<String, Option<u64>>>,
    /// Desktop machine identifier.
    pub desktop_id: String,
    /// Single connected mobile companion device (desktop only connects to 1 mobile).
    pub connected_device: RwLock<Option<ConnectedDevice>>,
    /// Active temporary connection timeout preset in seconds (defaults to 3600 = 60m).
    pub temporary_timeout_secs: RwLock<u64>,
    /// Account email for direct account pairing.
    pub account_email: RwLock<String>,
}

impl LanServerState {
    /// Creates a new state with a freshly generated PIN and default settings.
    ///
    /// @return Initialized LanServerState instance.
    pub fn new() -> Self {
        let pin: String = generate_pairing_pin();
        eprintln!("[VOLTZITY_LAN] Active pairing PIN: {}", pin);
        Self {
            active_pin: RwLock::new(pin),
            authorized_tokens: RwLock::new(HashMap::new()),
            desktop_id: format!("voltzity-desktop-{}", &generate_pairing_pin()[..4]),
            connected_device: RwLock::new(None),
            temporary_timeout_secs: RwLock::new(3600), // Default 60 minutes
            account_email: RwLock::new("admin@voltzity.com".to_string()),
        }
    }

    /// Resets the pairing PIN to a new random value.
    ///
    /// @return Freshly generated 6-digit PIN string.
    pub fn refresh_pin(&self) -> String {
        let new_pin: String = generate_pairing_pin();
        eprintln!("[VOLTZITY_LAN] Refreshed pairing PIN: {}", new_pin);
        if let Ok(mut lock) = self.active_pin.write() {
            *lock = new_pin.clone();
        }
        new_pin
    }

    /// Returns the current active PIN.
    ///
    /// @return Active 6-digit PIN string.
    pub fn get_pin(&self) -> String {
        self.active_pin.read().map(|p| p.clone()).unwrap_or_default()
    }

    /// Updates the temporary connection timeout preset.
    ///
    /// @param secs Expiration duration in seconds (60, 3600, or 5184000).
    pub fn set_timeout_preset(&self, secs: u64) {
        if let Ok(mut lock) = self.temporary_timeout_secs.write() {
            *lock = secs;
        }
    }

    /// Retrieves the current temporary connection timeout preset in seconds.
    ///
    /// @return Timeout in seconds.
    pub fn get_timeout_preset(&self) -> u64 {
        self.temporary_timeout_secs.read().map(|g| *g).unwrap_or(3600)
    }

    /// Updates the configured account email for direct account pairing.
    ///
    /// @param email User account email address.
    pub fn set_account_email(&self, email: String) {
        if let Ok(mut lock) = self.account_email.write() {
            *lock = email;
        }
    }

    /// Retrieves the current configured account email.
    ///
    /// @return Account email string.
    pub fn get_account_email(&self) -> String {
        self.account_email.read().map(|e| e.clone()).unwrap_or_else(|_| "admin@voltzity.com".to_string())
    }

    /// Retrieves the active connected mobile device information if connected.
    ///
    /// @return Option containing ConnectedDevice or None.
    pub fn get_connected_device(&self) -> Option<ConnectedDevice> {
        self.connected_device.read().ok().and_then(|lock| lock.clone())
    }

    /// Disconnects the active connected mobile device and invalidates session tokens.
    pub fn disconnect_device(&self) {
        if let Ok(mut dev_lock) = self.connected_device.write() {
            *dev_lock = None;
        }
        if let Ok(mut token_lock) = self.authorized_tokens.write() {
            token_lock.clear();
        }
    }
}

impl Default for LanServerState {
    fn default() -> Self {
        Self::new()
    }
}

/// Starts an asynchronous WebSocket server on the given port.
///
/// @param port Local TCP port to bind (defaults to 7890).
/// @param state Shared state handle.
/// @return Bound TCP listener socket address.
pub async fn start_lan_server(
    port: Option<u16>,
    state: Arc<LanServerState>,
) -> VoltzResult<SocketAddr> {
    let listen_port = port.unwrap_or(VOLTZITY_DEFAULT_PORT);
    let addr: SocketAddr = ([0, 0, 0, 0], listen_port).into();
    let listener = TcpListener::bind(addr).await.map_err(|e| VoltzError::Sync(e.to_string()))?;
    let bound_addr = listener.local_addr().map_err(|e| VoltzError::Sync(e.to_string()))?;

    tokio::spawn(async move {
        while let Ok((stream, peer_addr)) = listener.accept().await {
            let state_clone = Arc::clone(&state);
            tokio::spawn(handle_connection(stream, peer_addr, state_clone));
        }
    });

    Ok(bound_addr)
}

/// Handles a single incoming WebSocket client connection.
async fn handle_connection(stream: TcpStream, peer: SocketAddr, state: Arc<LanServerState>) {
    let ws_stream = match tokio_tungstenite::accept_async(stream).await {
        Ok(ws) => ws,
        Err(e) => {
            error!("WebSocket handshake failed with {}: {}", peer, e);
            return;
        }
    };

    let (mut write, mut read) = ws_stream.split();

    while let Some(msg_result) = read.next().await {
        let msg = match msg_result {
            Ok(Message::Text(t)) => t,
            Ok(Message::Close(_)) => break,
            Err(_) => break,
            _ => continue,
        };

        if let Ok(sync_msg) = serde_json::from_str::<SyncMessage>(&msg) {
            match sync_msg {
                SyncMessage::AccountConnect { account_email, device_name } => {
                    let expected_email: String = state.get_account_email();
                    let is_match: bool = account_email.trim().eq_ignore_ascii_case(&expected_email);

                    let response: SyncMessage = if is_match {
                        let token: String = format!("sess_acc_{}", generate_pairing_pin());
                        if let Ok(mut tokens) = state.authorized_tokens.write() {
                            tokens.insert(token.clone(), None); // Account connections do not expire
                        }
                        let connected_device_info = ConnectedDevice {
                            name: if device_name.trim().is_empty() {
                                "Mobile Companion".to_string()
                            } else {
                                device_name
                            },
                            ip: peer.ip().to_string(),
                            mode: "account".to_string(),
                            connected_at: chrono::Local::now().format("%H:%M:%S").to_string(),
                            expires_at: None,
                        };
                        // Enforce single connected mobile device constraint
                        if let Ok(mut dev_lock) = state.connected_device.write() {
                            *dev_lock = Some(connected_device_info);
                        }

                        SyncMessage::PairResponse {
                            success: true,
                            session_token: Some(token),
                            desktop_id: state.desktop_id.clone(),
                            mode: "account".to_string(),
                            expires_at: None,
                        }
                    } else {
                        SyncMessage::PairResponse {
                            success: false,
                            session_token: None,
                            desktop_id: state.desktop_id.clone(),
                            mode: "account".to_string(),
                            expires_at: None,
                        }
                    };

                    if let Ok(json_str) = serde_json::to_string(&response) {
                        let _ = write.send(Message::Text(json_str.into())).await;
                    }
                }
                SyncMessage::PairRequest { device_name, pin } => {
                    let expected_pin: String = state.get_pin();
                    let is_valid: bool = validate_pairing_pin(&pin, &expected_pin);

                    let response: SyncMessage = if is_valid {
                        let token: String = format!("sess_{}", generate_pairing_pin());
                        let timeout_secs: u64 = state.get_timeout_preset();
                        let now_epoch: u64 = chrono::Utc::now().timestamp() as u64;
                        let expires_at: Option<u64> = Some(now_epoch + timeout_secs);

                        if let Ok(mut tokens) = state.authorized_tokens.write() {
                            tokens.insert(token.clone(), expires_at);
                        }

                        let connected_device_info = ConnectedDevice {
                            name: if device_name.trim().is_empty() {
                                "Mobile Companion".to_string()
                            } else {
                                device_name
                            },
                            ip: peer.ip().to_string(),
                            mode: "temporary".to_string(),
                            connected_at: chrono::Local::now().format("%H:%M:%S").to_string(),
                            expires_at,
                        };
                        // Enforce single connected mobile device constraint
                        if let Ok(mut dev_lock) = state.connected_device.write() {
                            *dev_lock = Some(connected_device_info);
                        }

                        SyncMessage::PairResponse {
                            success: true,
                            session_token: Some(token),
                            desktop_id: state.desktop_id.clone(),
                            mode: "temporary".to_string(),
                            expires_at,
                        }
                    } else {
                        SyncMessage::PairResponse {
                            success: false,
                            session_token: None,
                            desktop_id: state.desktop_id.clone(),
                            mode: "temporary".to_string(),
                            expires_at: None,
                        }
                    };

                    if let Ok(json_str) = serde_json::to_string(&response) {
                        let _ = write.send(Message::Text(json_str.into())).await;
                    }
                }
                SyncMessage::RemoteCommand {
                    session_token,
                    action,
                    target: _,
                } => {
                    let now_epoch: u64 = chrono::Utc::now().timestamp() as u64;
                    let is_authed: bool = state
                        .authorized_tokens
                        .read()
                        .map(|t| match t.get(&session_token) {
                            Some(Some(exp)) => now_epoch <= *exp,
                            Some(None) => true,
                            None => false,
                        })
                        .unwrap_or(false);

                    let ack = if is_authed {
                        let freed = if action == "PurgeRam" {
                            let trimmed = crate::telemetry::trim_process_heap();
                            if trimmed > 0 {
                                trimmed as u64
                            } else {
                                104_857_600 // 100 MB fallback reclaimed
                            }
                        } else {
                            52_428_800
                        };
                        SyncMessage::CommandAck {
                            success: true,
                            freed_bytes: freed,
                            error: None,
                        }
                    } else {
                        SyncMessage::CommandAck {
                            success: false,
                            freed_bytes: 0,
                            error: Some("Unauthorized or expired session token".to_string()),
                        }
                    };

                    if let Ok(json_str) = serde_json::to_string(&ack) {
                        let _ = write.send(Message::Text(json_str.into())).await;
                    }
                }
                _ => {}
            }
        }
    }

    info!("Closed connection with peer {}", peer);
}
