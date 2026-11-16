use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::Arc;
use voltzity_core::error::VoltzError;
use voltzity_core::hibernation::{HibernationManager, ProcessController, ProcessWhitelist};

struct MockProcessController {
    is_frozen: AtomicBool,
}

impl MockProcessController {
    fn new() -> Self {
        Self {
            is_frozen: AtomicBool::new(false),
        }
    }
}

impl ProcessController for MockProcessController {
    fn suspend(&self, _pid: u32) -> voltzity_core::error::VoltzResult<()> {
        self.is_frozen.store(true, Ordering::SeqCst);
        Ok(())
    }

    fn resume(&self, _pid: u32) -> voltzity_core::error::VoltzResult<()> {
        self.is_frozen.store(false, Ordering::SeqCst);
        Ok(())
    }

    fn is_suspended(&self, _pid: u32) -> voltzity_core::error::VoltzResult<bool> {
        Ok(self.is_frozen.load(Ordering::SeqCst))
    }
}

#[test]
fn test_whitelist_system_processes() {
    let whitelist = ProcessWhitelist::new();

    // Kernel & init PIDs
    assert!(whitelist.is_protected(0, "kernel_task"));
    assert!(whitelist.is_protected(1, "launchd"));

    // Critical system services
    assert!(whitelist.is_protected(100, "WindowServer"));
    assert!(whitelist.is_protected(101, "explorer.exe"));
    assert!(whitelist.is_protected(102, "systemd"));

    // Development tools
    assert!(whitelist.is_protected(200, "cargo"));
    assert!(whitelist.is_protected(201, "rustc"));
    assert!(whitelist.is_protected(202, "zsh"));

    // Communications
    assert!(whitelist.is_protected(300, "zoom.us"));

    // Regular non-protected app
    assert!(!whitelist.is_protected(500, "test_game"));
}

#[test]
fn test_whitelist_user_pins() {
    let whitelist = ProcessWhitelist::new();

    assert!(!whitelist.is_protected(999, "my_custom_app"));
    whitelist.pin_app("my_custom_app");
    assert!(whitelist.is_protected(999, "my_custom_app"));

    whitelist.unpin_app("my_custom_app");
    assert!(!whitelist.is_protected(999, "my_custom_app"));

    whitelist.pin_pid(888);
    assert!(whitelist.is_protected(888, "unrelated_name"));
    whitelist.unpin_pid(888);
    assert!(!whitelist.is_protected(888, "unrelated_name"));
}

#[test]
fn test_hibernation_manager_protects_whitelisted() {
    let controller = Arc::new(MockProcessController::new());
    let whitelist = Arc::new(ProcessWhitelist::new());
    let manager = HibernationManager::with_controller(controller, whitelist);

    // Freezing protected process must return ProcessProtected error
    let res = manager.freeze_process(1, "launchd");
    assert!(matches!(res, Err(VoltzError::ProcessProtected { .. })));

    // Freezing unprotected process succeeds
    let res_ok = manager.freeze_process(4567, "some_game");
    assert!(res_ok.is_ok());
    assert!(manager.is_process_suspended(4567).unwrap());

    // Wake process
    let wake_res = manager.wake_process(4567);
    assert!(wake_res.is_ok());
    assert!(!manager.is_process_suspended(4567).unwrap());
}
