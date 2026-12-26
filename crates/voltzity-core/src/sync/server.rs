//! Async WebSocket server for desktop remote control pairing.

use crate::diagnostics::{log_error, log_info, log_warn};
use crate::error::{VoltzError, VoltzResult};
use crate::hibernation::HibernationManager;
use crate::sync::protocol::{
    generate_pairing_pin, generate_session_token, validate_pairing_pin, ConnectedDevice,
    SyncMessage, VOLTZITY_DEFAULT_PORT,
};
use futures_util::{SinkExt, StreamExt};
use std::collections::HashMap;
use std::net::{IpAddr, SocketAddr};
use std::sync::{Arc, RwLock};
use std::time::{Duration, Instant};
use sysinfo::{Pid, ProcessRefreshKind, ProcessesToUpdate, System};
use tokio::net::{TcpListener, TcpStream};
use tokio::sync::watch;
use tokio_tungstenite::tungstenite::handshake::server::{ErrorResponse, Request, Response};
use tokio_tungstenite::tungstenite::http::StatusCode;
use tokio_tungstenite::tungstenite::Message;

/// Maximum failed pairing attempts allowed per peer IP within the rate-limit window.
const MAX_FAILED_ATTEMPTS: u32 = 5;
/// Duration of the per-IP failed-attempt rate-limit window.
const RATE_LIMIT_WINDOW: Duration = Duration::from_secs(60);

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
    /// Configured account email for direct account pairing (`None` until a user signs in).
    pub account_email: RwLock<Option<String>>,
    /// Per-IP failed pairing attempt counter and window start timestamp.
    failed_attempts: RwLock<HashMap<IpAddr, (u32, Instant)>>,
    /// Hibernation manager used to execute remote process suspension commands.
    hibernation: Arc<HibernationManager>,
}

impl LanServerState {
    /// Creates a new state with a freshly generated PIN and default settings.
    ///
    /// # Returns
    /// Initialized [`LanServerState`] instance.
    pub fn new() -> Self {
        Self::with_hibernation(Arc::new(HibernationManager::new()))
    }

    /// Creates a new state sharing an existing [`HibernationManager`] (preserving user whitelist pins).
    pub fn with_hibernation(hibernation: Arc<HibernationManager>) -> Self {
        let pin: String = generate_pairing_pin();
        log_info("LanSync", "Initialized pairing state");
        Self {
            active_pin: RwLock::new(pin),
            authorized_tokens: RwLock::new(HashMap::new()),
            desktop_id: format!("voltzity-desktop-{}", &generate_pairing_pin()[..4]),
            connected_device: RwLock::new(None),
            temporary_timeout_secs: RwLock::new(3600), // Default 60 minutes
            account_email: RwLock::new(None),
            failed_attempts: RwLock::new(HashMap::new()),
            hibernation,
        }
    }

    /// Resets the pairing PIN to a new random value.
    ///
    /// # Returns
    /// Freshly generated 6-digit PIN string.
    pub fn refresh_pin(&self) -> String {
        let new_pin: String = generate_pairing_pin();
        if let Ok(mut lock) = self.active_pin.write() {
            *lock = new_pin.clone();
        }
        new_pin
    }

    /// Returns the current active PIN.
    ///
    /// # Returns
    /// Active 6-digit PIN string.
    pub fn get_pin(&self) -> String {
        self.active_pin.read().map(|p| p.clone()).unwrap_or_default()
    }

    /// Updates the temporary connection timeout preset.
    ///
    /// # Arguments
    /// * `secs` - Expiration duration in seconds (60, 3600, or 5184000).
    pub fn set_timeout_preset(&self, secs: u64) {
        if let Ok(mut lock) = self.temporary_timeout_secs.write() {
            *lock = secs;
        }
    }

    /// Retrieves the current temporary connection timeout preset in seconds.
    ///
    /// # Returns
    /// Timeout in seconds.
    pub fn get_timeout_preset(&self) -> u64 {
        self.temporary_timeout_secs
            .read()
            .map(|g| *g)
            .unwrap_or(3600)
    }

    /// Updates the configured account email for direct account pairing.
    /// Passing an empty/whitespace string clears the configured email.
    ///
    /// # Arguments
    /// * `email` - User account email address.
    pub fn set_account_email(&self, email: String) {
        if let Ok(mut lock) = self.account_email.write() {
            let trimmed = email.trim().to_string();
            *lock = if trimmed.is_empty() || trimmed.to_lowercase().ends_with("@voltzity.local") {
                None
            } else {
                Some(trimmed)
            };
        }
    }

    /// Retrieves the current configured account email, or an empty string if unset.
    ///
    /// # Returns
    /// Account email string.
    pub fn get_account_email(&self) -> String {
        self.account_email
            .read()
            .ok()
            .and_then(|e| e.clone())
            .unwrap_or_default()
    }

    /// Retrieves the active connected mobile device information if connected.
    ///
    /// # Returns
    /// `Option<ConnectedDevice>` if a companion is paired.
    pub fn get_connected_device(&self) -> Option<ConnectedDevice> {
        self.connected_device
            .read()
            .ok()
            .and_then(|lock| lock.clone())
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

    /// Checks whether the given peer IP is currently rate-limited for pairing attempts.
    pub fn is_rate_limited(&self, ip: IpAddr) -> bool {
        let now = Instant::now();
        if let Ok(mut lock) = self.failed_attempts.write() {
            if let Some((count, window_start)) = lock.get(&ip).copied() {
                if now.duration_since(window_start) >= RATE_LIMIT_WINDOW {
                    lock.remove(&ip);
                    return false;
                }
                return count >= MAX_FAILED_ATTEMPTS;
            }
        }
        false
    }

    /// Records a failed pairing attempt for the given peer IP.
    fn record_failed_attempt(&self, ip: IpAddr) {
        let now = Instant::now();
        if let Ok(mut lock) = self.failed_attempts.write() {
            let entry = lock.entry(ip).or_insert((0, now));
            if now.duration_since(entry.1) >= RATE_LIMIT_WINDOW {
                *entry = (1, now);
            } else {
                entry.0 = entry.0.saturating_add(1);
            }
        }
    }

    /// Clears failed pairing attempt tracking for an IP after successful authentication.
    fn clear_failed_attempts(&self, ip: IpAddr) {
        if let Ok(mut lock) = self.failed_attempts.write() {
            lock.remove(&ip);
        }
    }

    /// Registers a newly paired device, replacing any prior companion and invalidating old tokens.
    fn register_connected_device(
        &self,
        peer_ip: IpAddr,
        device_name: String,
        mode: &str,
        token_prefix: &str,
        expires_at: Option<u64>,
    ) -> SyncMessage {
        let token = generate_session_token(token_prefix);
        if let Ok(mut tokens) = self.authorized_tokens.write() {
            tokens.clear();
            tokens.insert(token.clone(), expires_at);
        }

        let clean_name = if device_name.trim().is_empty() {
            "Mobile Companion".to_string()
        } else {
            device_name.trim().to_string()
        };

        let connected_device_info = ConnectedDevice {
            name: clean_name,
            ip: peer_ip.to_string(),
            mode: mode.to_string(),
            connected_at: chrono::Local::now().format("%H:%M:%S").to_string(),
            expires_at,
        };

        if let Ok(mut dev_lock) = self.connected_device.write() {
            *dev_lock = Some(connected_device_info);
        }

        self.clear_failed_attempts(peer_ip);

        SyncMessage::PairResponse {
            success: true,
            session_token: Some(token),
            desktop_id: self.desktop_id.clone(),
            mode: mode.to_string(),
            expires_at,
        }
    }

    /// Validates a session token and prunes expired tokens.
    fn validate_and_prune_token(&self, session_token: &str, now_epoch: u64) -> bool {
        if let Ok(mut tokens) = self.authorized_tokens.write() {
            tokens.retain(|_, exp| match exp {
                Some(e) => now_epoch <= *e,
                None => true,
            });
            return tokens.contains_key(session_token);
        }
        false
    }
}

impl Default for LanServerState {
    fn default() -> Self {
        Self::new()
    }
}

/// Starts an asynchronous WebSocket server on the given port.
///
/// # Arguments
/// * `port` - Local TCP port to bind (defaults to [`VOLTZITY_DEFAULT_PORT`]).
/// * `state` - Shared state handle.
///
/// # Returns
/// Bound TCP listener socket address.
///
/// # Errors
/// Returns [`VoltzError::Sync`] if binding fails.
pub async fn start_lan_server(
    port: Option<u16>,
    state: Arc<LanServerState>,
) -> VoltzResult<SocketAddr> {
    let (addr, _shutdown_tx) = start_lan_server_with_shutdown(port, state).await?;
    Ok(addr)
}

/// Starts an asynchronous WebSocket server and returns a shutdown signal sender.
///
/// # Arguments
/// * `port` - Local TCP port to bind (defaults to [`VOLTZITY_DEFAULT_PORT`]).
/// * `state` - Shared state handle.
///
/// # Returns
/// Tuple of the bound [`SocketAddr`] and a [`watch::Sender<bool>`] that stops the accept loop
/// when `true` is sent.
pub async fn start_lan_server_with_shutdown(
    port: Option<u16>,
    state: Arc<LanServerState>,
) -> VoltzResult<(SocketAddr, watch::Sender<bool>)> {
    let listen_port = port.unwrap_or(VOLTZITY_DEFAULT_PORT);
    let addr: SocketAddr = ([0, 0, 0, 0], listen_port).into();
    let listener = TcpListener::bind(addr)
        .await
        .map_err(|e| VoltzError::Sync(e.to_string()))?;
    let bound_addr = listener
        .local_addr()
        .map_err(|e| VoltzError::Sync(e.to_string()))?;

    let (shutdown_tx, mut shutdown_rx) = watch::channel(false);

    tokio::spawn(async move {
        loop {
            tokio::select! {
                _ = shutdown_rx.changed() => {
                    if *shutdown_rx.borrow() {
                        log_info("LanSync", "LAN sync server shutting down");
                        break;
                    }
                }
                accept_res = listener.accept() => {
                    match accept_res {
                        Ok((stream, peer_addr)) => {
                            let state_clone = Arc::clone(&state);
                            tokio::spawn(handle_connection(stream, peer_addr, state_clone));
                        }
                        Err(e) => {
                            log_warn("LanSync", &format!("LAN sync accept error: {e}"));
                        }
                    }
                }
            }
        }
    });

    Ok((bound_addr, shutdown_tx))
}

fn is_allowed_ws_origin(origin: &str) -> bool {
    let lower = origin.trim().to_ascii_lowercase();
    lower.starts_with("tauri://")
        || lower.starts_with("http://tauri.localhost")
        || lower.starts_with("https://tauri.localhost")
        || lower.starts_with("http://localhost")
        || lower.starts_with("http://127.0.0.1")
}

/// Handles a single incoming WebSocket client connection.
async fn handle_connection(stream: TcpStream, peer: SocketAddr, state: Arc<LanServerState>) {
    let ws_stream = match tokio_tungstenite::accept_hdr_async(
        stream,
        #[allow(clippy::result_large_err)]
        |req: &Request, res: Response| -> Result<Response, ErrorResponse> {
            if let Some(origin_val) = req.headers().get("origin") {
                let origin_str = origin_val.to_str().unwrap_or("");
                if !is_allowed_ws_origin(origin_str) {
                    log_warn(
                        "LanSync",
                        &format!("Rejected WebSocket from untrusted Origin: {origin_str}"),
                    );
                    let mut err_res = ErrorResponse::new(Some("Forbidden Origin".to_string()));
                    *err_res.status_mut() = StatusCode::FORBIDDEN;
                    return Err(err_res);
                }
            }
            Ok(res)
        },
    )
    .await
    {
        Ok(ws) => ws,
        Err(e) => {
            log_error("LanSync", &format!("WebSocket handshake failed with {peer}: {e}"));
            return;
        }
    };

    let (mut write, mut read) = ws_stream.split();
    let mut is_paired_session = false;
    let mut telemetry_engine = crate::telemetry::TelemetryEngine::new();
    let mut telemetry_tick = tokio::time::interval_at(
        tokio::time::Instant::now() + tokio::time::Duration::from_secs(3),
        tokio::time::Duration::from_secs(3),
    );
    telemetry_tick.set_missed_tick_behavior(tokio::time::MissedTickBehavior::Skip);

    loop {
        tokio::select! {
            _ = telemetry_tick.tick(), if is_paired_session => {
                let mem = telemetry_engine.get_memory_snapshot();
                let cpu = telemetry_engine.get_cpu_snapshot();
                let batt = telemetry_engine.get_battery_snapshot();
                let update = SyncMessage::TelemetryUpdate {
                    memory: mem,
                    cpu_percent: cpu.total_usage_percent,
                    battery_percent: batt.charge_percent,
                    top_apps: Vec::new(),
                };
                if let Ok(json_str) = serde_json::to_string(&update) {
                    if let Err(e) = write.send(Message::Text(json_str.into())).await {
                        log_warn("LanSync", &format!("Failed to push TelemetryUpdate to {peer}: {e}"));
                        break;
                    }
                }
            }
            maybe_msg = read.next() => {
                let msg_result = match maybe_msg {
                    Some(res) => res,
                    None => break,
                };
                let msg = match msg_result {
                    Ok(Message::Text(t)) => t,
                    Ok(Message::Close(_)) => break,
                    Err(e) => {
                        log_warn("LanSync", &format!("WebSocket read error from {peer}: {e}"));
                        break;
                    }
                    _ => continue,
                };

                let sync_msg = match serde_json::from_str::<SyncMessage>(&msg) {
                    Ok(m) => m,
                    Err(e) => {
                        log_warn("LanSync", &format!("Ignoring malformed SyncMessage from {peer}: {e}"));
                        continue;
                    }
                };

        let response_opt: Option<SyncMessage> = match sync_msg {
            SyncMessage::AccountConnect {
                account_email,
                device_name,
            } => {
                if state.is_rate_limited(peer.ip()) {
                    Some(SyncMessage::PairResponse {
                        success: false,
                        session_token: None,
                        desktop_id: state.desktop_id.clone(),
                        mode: "account".to_string(),
                        expires_at: None,
                    })
                } else {
                    let expected_email = state.get_account_email();
                    let is_match = !expected_email.is_empty()
                        && account_email.trim().eq_ignore_ascii_case(&expected_email);

                    if is_match {
                        Some(state.register_connected_device(
                            peer.ip(),
                            device_name,
                            "account",
                            "sess_acc_",
                            None,
                        ))
                    } else {
                        state.record_failed_attempt(peer.ip());
                        Some(SyncMessage::PairResponse {
                            success: false,
                            session_token: None,
                            desktop_id: state.desktop_id.clone(),
                            mode: "account".to_string(),
                            expires_at: None,
                        })
                    }
                }
            }
            SyncMessage::PairRequest { device_name, pin } => {
                if state.is_rate_limited(peer.ip()) {
                    Some(SyncMessage::PairResponse {
                        success: false,
                        session_token: None,
                        desktop_id: state.desktop_id.clone(),
                        mode: "temporary".to_string(),
                        expires_at: None,
                    })
                } else {
                    let expected_pin = state.get_pin();
                    let is_valid = validate_pairing_pin(&pin, &expected_pin);

                    if is_valid {
                        let timeout_secs = state.get_timeout_preset();
                        let now_epoch = chrono::Utc::now().timestamp().max(0) as u64;
                        let expires_at = Some(now_epoch.saturating_add(timeout_secs));
                        Some(state.register_connected_device(
                            peer.ip(),
                            device_name,
                            "temporary",
                            "sess_",
                            expires_at,
                        ))
                    } else {
                        state.record_failed_attempt(peer.ip());
                        Some(SyncMessage::PairResponse {
                            success: false,
                            session_token: None,
                            desktop_id: state.desktop_id.clone(),
                            mode: "temporary".to_string(),
                            expires_at: None,
                        })
                    }
                }
            }
            SyncMessage::RemoteCommand {
                session_token,
                action,
                target,
            } => {
                let now_epoch = chrono::Utc::now().timestamp().max(0) as u64;
                if !state.validate_and_prune_token(&session_token, now_epoch) {
                    Some(SyncMessage::CommandAck {
                        success: false,
                        freed_bytes: 0,
                        error: Some("Unauthorized or expired session token".to_string()),
                    })
                } else {
                    let ack = match action.as_str() {
                        "PurgeRam" => {
                            let trimmed = crate::telemetry::trim_process_heap();
                            SyncMessage::CommandAck {
                                success: true,
                                freed_bytes: trimmed as u64,
                                error: None,
                            }
                        }
                        "HibernateApp" => {
                            if let Some(pid_str) = target.as_deref() {
                                match pid_str.trim().parse::<u32>() {
                                    Ok(pid) => {
                                        let mut sys = System::new();
                                        let target_pid = Pid::from_u32(pid);
                                        sys.refresh_processes_specifics(
                                            ProcessesToUpdate::Some(&[target_pid]),
                                            true,
                                            ProcessRefreshKind::nothing(),
                                        );
                                        let proc_name = sys
                                            .process(target_pid)
                                            .map(|p| p.name().to_string_lossy().to_string());
                                        match proc_name {
                                            Some(real_name) => {
                                                match state.hibernation.freeze_process(pid, &real_name) {
                                                    Ok(()) => {
                                                        log_info(
                                                            "LanSync",
                                                            &format!("Remote hibernated pid={pid} ({real_name})"),
                                                        );
                                                        SyncMessage::CommandAck {
                                                            success: true,
                                                            freed_bytes: 0,
                                                            error: None,
                                                        }
                                                    }
                                                    Err(e) => SyncMessage::CommandAck {
                                                        success: false,
                                                        freed_bytes: 0,
                                                        error: Some(e.to_string()),
                                                    },
                                                }
                                            }
                                            None => SyncMessage::CommandAck {
                                                success: false,
                                                freed_bytes: 0,
                                                error: Some(format!("Process {pid} not found")),
                                            },
                                        }
                                    }
                                    Err(_) => SyncMessage::CommandAck {
                                        success: false,
                                        freed_bytes: 0,
                                        error: Some("Invalid PID target for HibernateApp".to_string()),
                                    },
                                }
                            } else {
                                SyncMessage::CommandAck {
                                    success: false,
                                    freed_bytes: 0,
                                    error: Some("Missing target PID for HibernateApp".to_string()),
                                }
                            }
                        }
                        _ => SyncMessage::CommandAck {
                            success: false,
                            freed_bytes: 0,
                            error: Some(format!("Unsupported remote action: {}", action)),
                        },
                    };
                    Some(ack)
                }
            }
            _ => None,
        };

        if let Some(resp) = response_opt {
            if matches!(resp, SyncMessage::PairResponse { success: true, .. }) {
                is_paired_session = true;
            }
            if let Ok(json_str) = serde_json::to_string(&resp) {
                if let Err(e) = write.send(Message::Text(json_str.into())).await {
                    log_warn("LanSync", &format!("Failed to send WebSocket response to {peer}: {e}"));
                    break;
                }
            }
        }
            }
        }
    }

    log_info("LanSync", &format!("Closed connection with peer {peer}"));
}
