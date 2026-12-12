use std::io::Cursor;
use voltzity_desktop_lib::native_messaging::{
    read_native_message, write_native_message, ExtensionMessage, HostMessage,
};

#[test]
fn test_native_messaging_framing_roundtrip() {
    let msg = HostMessage::Pong {
        timestamp: 1731750000,
    };

    let mut buffer = Vec::new();
    write_native_message(&mut buffer, &msg).expect("Failed to write message");

    // Protocol requires first 4 bytes to be little-endian / native payload length
    assert!(buffer.len() > 4);
    let payload_len = buffer.len() - 4;

    let len_prefix = u32::from_ne_bytes([buffer[0], buffer[1], buffer[2], buffer[3]]) as usize;
    assert_eq!(len_prefix, payload_len);
}

#[test]
fn test_traffic_light_position_config() {
    let conf_str = include_str!("../tauri.conf.json");
    let conf: tauri::Config = serde_json::from_str(conf_str).expect("Valid tauri.conf.json");
    let win = &conf.app.windows[0];
    let pos = win.traffic_light_position.as_ref().expect("traffic_light_position must be present");
    assert_eq!(pos.x, 16.0);
    assert_eq!(pos.y, 27.0);
}

#[test]
fn test_read_native_message_ping() {
    // Construct valid 32-bit framed JSON for ExtensionMessage::Ping
    let json_bytes = br#"{"type":"Ping"}"#;
    let length = (json_bytes.len() as u32).to_ne_bytes();

    let mut stream = Vec::new();
    stream.extend_from_slice(&length);
    stream.extend_from_slice(json_bytes);

    let mut cursor = Cursor::new(stream);
    let parsed = read_native_message(&mut cursor).expect("Failed to parse native message");

    match parsed {
        ExtensionMessage::Ping => {}
        _ => panic!("Expected ExtensionMessage::Ping"),
    }
}

#[test]
fn test_chromium_manifest_no_wildcard_and_escapes_path() {
    use voltzity_desktop_lib::native_messaging::installer::{
        generate_chromium_manifest, SupportedBrowser,
    };

    let manifest_json = generate_chromium_manifest("/Applications/Voltz\"ity\\Host");
    assert!(!manifest_json.contains("chrome-extension://*"));

    let parsed: serde_json::Value =
        serde_json::from_str(&manifest_json).expect("Manifest must be valid JSON");
    assert_eq!(parsed["path"], "/Applications/Voltz\"ity\\Host");
    assert_eq!(
        "chrome".parse::<SupportedBrowser>().ok(),
        Some(SupportedBrowser::Chrome)
    );
    assert!("unknown_browser".parse::<SupportedBrowser>().is_err());
}
