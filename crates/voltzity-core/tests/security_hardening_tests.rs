use std::net::{IpAddr, Ipv4Addr};
use std::path::Path;
use tempfile::tempdir;
use voltzity_core::hibernation::{HibernationManager, ProcessController, UnixProcessController};
use voltzity_core::license::LicenseManager;
use voltzity_core::sync::{generate_session_token, LanServerState};
use voltzity_core::utils::{validate_trash_path, validate_user_path};

#[test]
fn test_validate_user_path_rejects_traversal_and_system_roots() {
    assert!(validate_user_path(Path::new("")).is_err());
    assert!(validate_user_path(Path::new("/tmp/../etc/passwd")).is_err());
    assert!(validate_user_path(Path::new("/System")).is_err());
    assert!(validate_user_path(Path::new("/usr/bin")).is_err());

    let dir = tempdir().expect("tempdir");
    let validated = validate_user_path(dir.path()).expect("valid temp dir should pass");
    assert!(validated.is_absolute());
}

#[test]
fn test_validate_trash_path_blocks_protected_roots() {
    assert!(validate_trash_path(Path::new("/Applications")).is_err());

    let dir = tempdir().expect("tempdir");
    let file_path = dir.path().join("sample.log");
    std::fs::write(&file_path, b"test").expect("write temp file");
    assert!(validate_trash_path(&file_path).is_ok());
}

#[cfg(unix)]
#[test]
fn test_unix_controller_rejects_dangerous_pids() {
    let ctrl = UnixProcessController::new();
    assert!(ctrl.suspend(0).is_err());
    assert!(ctrl.suspend(1).is_err());
    assert!(ctrl.suspend(u32::MAX).is_err());

    assert!(ctrl.resume(0).is_err());
    assert!(ctrl.resume(1).is_err());
    assert!(ctrl.resume(u32::MAX).is_err());

    let mgr = HibernationManager::new();
    assert!(mgr.wake_process(0).is_err());
    assert!(mgr.wake_process(1).is_err());
}

#[test]
fn test_lan_server_no_default_email_and_high_entropy_tokens() {
    let state = LanServerState::new();
    assert!(state.get_account_email().is_empty());

    let token_a = generate_session_token("sess_");
    let token_b = generate_session_token("sess_");
    assert!(token_a.starts_with("sess_"));
    assert_eq!(token_a.len(), "sess_".len() + 64);
    assert_ne!(token_a, token_b);

    let peer_ip = IpAddr::V4(Ipv4Addr::new(192, 168, 1, 42));
    assert!(!state.is_rate_limited(peer_ip));
}

#[test]
fn test_license_manager_gates_pro_features() {
    let mgr = LicenseManager::new();
    assert!(mgr.check_feature_access("autopilot_rules").is_err());
    assert!(mgr.check_feature_access("developer_bloat_auto").is_err());
    assert!(mgr.check_feature_access("lan_sync_remote").is_err());
    assert!(mgr.check_feature_access("batch_uninstall").is_err());
    assert!(mgr.check_feature_access("basic_memory_purge").is_ok());

    mgr.set_demo_override(true);
    assert!(mgr.check_feature_access("autopilot_rules").is_ok());
}

#[test]
fn test_protected_system_roots_block_library_users_and_guest_email() {
    use std::path::Path;
    assert!(validate_user_path(Path::new("/Library")).is_err());
    assert!(validate_user_path(Path::new("/Users")).is_err());
    assert!(validate_user_path(Path::new("/var")).is_err());

    let lan = LanServerState::new();
    lan.set_account_email("guest@voltzity.local".to_string());
    assert_eq!(lan.get_account_email(), "");
}

#[test]
fn test_safe_trash_enforces_validation_directly() {
    use voltzity_core::storage::{safe_trash, safe_trash_batch};
    assert!(safe_trash("/", true).is_err());
    assert!(safe_trash("/System", true).is_err());
    assert!(safe_trash_batch(&["/Applications", "/usr/bin"], true).is_err());
}
