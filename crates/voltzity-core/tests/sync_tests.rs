use std::sync::Arc;
use voltzity_core::sync::{
    generate_pairing_pin, start_lan_server, validate_pairing_pin, LanServerState, SyncMessage,
};

#[test]
fn test_pin_generation_and_validation() {
    let pin = generate_pairing_pin();
    assert_eq!(pin.len(), 6);
    assert!(pin.chars().all(|c| c.is_ascii_digit()));

    assert!(validate_pairing_pin(&pin, &pin));
    assert!(validate_pairing_pin(&format!(" {} ", pin), &pin));
    assert!(!validate_pairing_pin("000000", &pin));
}

#[tokio::test]
async fn test_lan_server_startup_and_state() {
    let state = Arc::new(LanServerState::new());
    let initial_pin = state.get_pin();
    assert_eq!(initial_pin.len(), 6);

    // Bind on ephemeral port (port 0)
    let addr = start_lan_server(Some(0), Arc::clone(&state))
        .await
        .expect("Failed to start LAN server");

    assert!(addr.port() > 0);

    // Refresh PIN
    let new_pin = state.refresh_pin();
    assert_ne!(initial_pin, new_pin);
    assert_eq!(state.get_pin(), new_pin);
}

#[test]
fn test_sync_message_serialization() {
    let msg = SyncMessage::PairRequest {
        device_name: "MacBook Pro".to_string(),
        pin: "123456".to_string(),
    };

    let json = serde_json::to_string(&msg).expect("Serialization failed");
    assert!(json.contains("PairRequest"));
    assert!(json.contains("MacBook Pro"));

    let deserialized: SyncMessage = serde_json::from_str(&json).expect("Deserialization failed");
    match deserialized {
        SyncMessage::PairRequest { device_name, pin } => {
            assert_eq!(device_name, "MacBook Pro");
            assert_eq!(pin, "123456");
        }
        _ => panic!("Unexpected deserialized variant"),
    }
}

#[tokio::test]
async fn test_websocket_e2e_pairing_and_purge_command() {
    use futures_util::{SinkExt, StreamExt};
    use tokio_tungstenite::connect_async;
    use tokio_tungstenite::tungstenite::Message;

    let state = Arc::new(LanServerState::new());
    let active_pin = state.get_pin();

    // Start on ephemeral port
    let addr = start_lan_server(Some(0), Arc::clone(&state))
        .await
        .expect("Failed to start server");

    let ws_url = format!("ws://127.0.0.1:{}/", addr.port());
    let (ws_stream, _) = connect_async(&ws_url).await.expect("Failed to connect");
    let (mut write, mut read) = ws_stream.split();

    // 1. Send invalid PIN
    let invalid_req = SyncMessage::PairRequest {
        device_name: "Pixel 8".to_string(),
        pin: "000000".to_string(),
    };
    write
        .send(Message::Text(serde_json::to_string(&invalid_req).unwrap().into()))
        .await
        .unwrap();

    let invalid_resp_msg = read.next().await.unwrap().unwrap();
    let invalid_resp: SyncMessage = match invalid_resp_msg {
        Message::Text(t) => serde_json::from_str(&t).unwrap(),
        _ => panic!("Expected text message"),
    };

    match invalid_resp {
        SyncMessage::PairResponse { success, session_token, .. } => {
            assert!(!success);
            assert!(session_token.is_none());
        }
        _ => panic!("Expected PairResponse"),
    }

    // 2. Send valid PIN
    let valid_req = SyncMessage::PairRequest {
        device_name: "Pixel 8".to_string(),
        pin: active_pin,
    };
    write
        .send(Message::Text(serde_json::to_string(&valid_req).unwrap().into()))
        .await
        .unwrap();

    let valid_resp_msg = read.next().await.unwrap().unwrap();
    let valid_resp: SyncMessage = match valid_resp_msg {
        Message::Text(t) => serde_json::from_str(&t).unwrap(),
        _ => panic!("Expected text message"),
    };

    let token = match valid_resp {
        SyncMessage::PairResponse { success, session_token, .. } => {
            assert!(success);
            assert!(session_token.is_some());
            session_token.unwrap()
        }
        _ => panic!("Expected PairResponse"),
    };

    // 3. Dispatch RemoteCommand to PurgeRam
    let purge_cmd = SyncMessage::RemoteCommand {
        session_token: token,
        action: "PurgeRam".to_string(),
        target: None,
    };
    write
        .send(Message::Text(serde_json::to_string(&purge_cmd).unwrap().into()))
        .await
        .unwrap();

    let ack_msg = read.next().await.unwrap().unwrap();
    let ack: SyncMessage = match ack_msg {
        Message::Text(t) => serde_json::from_str(&t).unwrap(),
        _ => panic!("Expected text message"),
    };

    match ack {
        SyncMessage::CommandAck { success, freed_bytes, error } => {
            assert!(success);
            assert!(freed_bytes > 0);
            assert!(error.is_none());
        }
        _ => panic!("Expected CommandAck"),
    }

    // 4. Verify Desktop tracks active connected device
    let connected = state.get_connected_device().expect("Device should be registered");
    assert_eq!(connected.name, "Pixel 8");
    assert_eq!(connected.mode, "temporary");
    assert!(connected.expires_at.is_some());
}

#[tokio::test]
async fn test_account_connect_flow_and_single_companion() {
    use futures_util::{SinkExt, StreamExt};
    use tokio_tungstenite::connect_async;
    use tokio_tungstenite::tungstenite::Message;

    let state = Arc::new(LanServerState::new());
    state.set_account_email("admin@voltzity.com".to_string());

    let addr = start_lan_server(Some(0), Arc::clone(&state))
        .await
        .expect("Failed to start server");

    let ws_url = format!("ws://127.0.0.1:{}/", addr.port());
    let (ws_stream, _) = connect_async(&ws_url).await.expect("Failed to connect");
    let (mut write, mut read) = ws_stream.split();

    // 1. Account connect with wrong email
    let wrong_email_req = SyncMessage::AccountConnect {
        account_email: "intruder@domain.com".to_string(),
        device_name: "Rogue Phone".to_string(),
    };
    write
        .send(Message::Text(serde_json::to_string(&wrong_email_req).unwrap().into()))
        .await
        .unwrap();

    let resp_msg = read.next().await.unwrap().unwrap();
    let resp: SyncMessage = match resp_msg {
        Message::Text(t) => serde_json::from_str(&t).unwrap(),
        _ => panic!("Expected text message"),
    };
    match resp {
        SyncMessage::PairResponse { success, .. } => assert!(!success),
        _ => panic!("Expected PairResponse"),
    }

    // 2. Account connect with matching email
    let matching_req = SyncMessage::AccountConnect {
        account_email: "admin@voltzity.com".to_string(),
        device_name: "Admin Pixel 8".to_string(),
    };
    write
        .send(Message::Text(serde_json::to_string(&matching_req).unwrap().into()))
        .await
        .unwrap();

    let resp_msg2 = read.next().await.unwrap().unwrap();
    let resp2: SyncMessage = match resp_msg2 {
        Message::Text(t) => serde_json::from_str(&t).unwrap(),
        _ => panic!("Expected text message"),
    };
    match resp2 {
        SyncMessage::PairResponse { success, mode, expires_at, session_token, .. } => {
            assert!(success);
            assert_eq!(mode, "account");
            assert!(expires_at.is_none());
            assert!(session_token.is_some());
        }
        _ => panic!("Expected PairResponse"),
    }

    let dev = state.get_connected_device().expect("Device must be connected");
    assert_eq!(dev.name, "Admin Pixel 8");
    assert_eq!(dev.mode, "account");

    // 3. Test Disconnect
    state.disconnect_device();
    assert!(state.get_connected_device().is_none());
}

#[test]
fn test_temporary_timeout_presets() {
    let state = LanServerState::new();
    assert_eq!(state.get_timeout_preset(), 3600); // 60 minutes default

    state.set_timeout_preset(60); // 60 seconds
    assert_eq!(state.get_timeout_preset(), 60);

    state.set_timeout_preset(5184000); // 60 days
    assert_eq!(state.get_timeout_preset(), 5184000);
}
