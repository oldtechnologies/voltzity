//! Browser Native Messaging host protocol handler.
//!
//! Implements the Chrome/Firefox 32-bit native messaging length-prefixed protocol
//! over standard input/output streams (stdin/stdout).

use byteorder::{ByteOrder, NativeEndian};
use serde::{Deserialize, Serialize};
use std::io::{self, Read, Write};

/// Incoming message sent from the browser extension.
#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(tag = "type", content = "payload")]
pub enum ExtensionMessage {
    /// Ping heartbeat.
    Ping,
    /// Extension reports currently open browser tabs and idle stats.
    ReportTabs {
        /// Number of open tabs.
        tab_count: usize,
        /// Number of audible active tabs.
        audible_tabs: usize,
        /// Estimated memory consumption in megabytes.
        estimated_mb: f64,
    },
    /// Request optimization instructions from desktop engine.
    GetOptimizationDirectives,
    /// Extension confirms a tab was discarded.
    TabDiscardAck {
        /// Discarded browser tab ID.
        tab_id: u32,
        /// Estimated RAM freed in bytes.
        freed_bytes: u64,
    },
}

/// Outgoing message sent to the browser extension.
#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(tag = "type", content = "payload")]
pub enum HostMessage {
    /// Pong response.
    Pong {
        /// Timestamp.
        timestamp: u64,
    },
    /// Directives instructing extension to discard idle tabs.
    DiscardDirective {
        /// Maximum idle minutes before discarding.
        idle_threshold_minutes: u32,
        /// Whether audible tabs are protected (always true).
        protect_audible: bool,
        /// Whether pinned tabs are protected (always true).
        protect_pinned: bool,
    },
    /// General acknowledgment.
    Ack {
        /// Status.
        status: String,
    },
}

/// Reads a length-prefixed JSON message from the input stream.
///
/// @param reader Source byte stream (e.g. stdin).
/// @return Deserialized [`ExtensionMessage`].
pub fn read_native_message<R: Read>(reader: &mut R) -> io::Result<ExtensionMessage> {
    let mut length_buf = [0u8; 4];
    reader.read_exact(&mut length_buf)?;
    let length = NativeEndian::read_u32(&length_buf) as usize;

    if length > 10 * 1024 * 1024 {
        return Err(io::Error::new(
            io::ErrorKind::InvalidData,
            "Message exceeds 10MB limit",
        ));
    }

    let mut msg_buf = vec![0u8; length];
    reader.read_exact(&mut msg_buf)?;

    serde_json::from_slice(&msg_buf)
        .map_err(|e| io::Error::new(io::ErrorKind::InvalidData, e.to_string()))
}

/// Writes a length-prefixed JSON message to the output stream.
///
/// @param writer Destination byte stream (e.g. stdout).
/// @param msg Message to serialize and transmit.
pub fn write_native_message<W: Write>(writer: &mut W, msg: &HostMessage) -> io::Result<()> {
    let json_bytes = serde_json::to_vec(msg)
        .map_err(|e| io::Error::new(io::ErrorKind::InvalidData, e.to_string()))?;

    let length = u32::try_from(json_bytes.len())
        .map_err(|_| io::Error::new(io::ErrorKind::InvalidData, "Message exceeds u32 length"))?;
    let mut length_buf = [0u8; 4];
    NativeEndian::write_u32(&mut length_buf, length);

    writer.write_all(&length_buf)?;
    writer.write_all(&json_bytes)?;
    writer.flush()?;
    Ok(())
}

/// Continuous message loop processing stdin until clean EOF or returning on stream/protocol error.
pub fn run_host_loop() -> io::Result<()> {
    let mut stdin = io::stdin();
    let mut stdout = io::stdout();

    loop {
        let msg = match read_native_message(&mut stdin) {
            Ok(msg) => msg,
            Err(e) if e.kind() == io::ErrorKind::UnexpectedEof => break,
            Err(e) => return Err(e),
        };

        let now_secs = std::time::SystemTime::now()
            .duration_since(std::time::UNIX_EPOCH)
            .map(|d| d.as_secs())
            .unwrap_or(0);

        let response = match msg {
            ExtensionMessage::Ping => HostMessage::Pong {
                timestamp: now_secs,
            },
            ExtensionMessage::ReportTabs { .. } => HostMessage::Ack {
                status: "Tabs logged".to_string(),
            },
            ExtensionMessage::GetOptimizationDirectives => HostMessage::DiscardDirective {
                idle_threshold_minutes: 15,
                protect_audible: true,
                protect_pinned: true,
            },
            ExtensionMessage::TabDiscardAck { .. } => HostMessage::Ack {
                status: "Discard recorded".to_string(),
            },
        };

        write_native_message(&mut stdout, &response)?;
    }

    Ok(())
}
