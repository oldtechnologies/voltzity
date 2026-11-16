//! Security and system stability whitelist for process hibernation.
//!
//! Prevents critical operating system components, window managers,
//! audio servers, active video calls, shells, compilers, and user-pinned
//! applications from being frozen.

use std::collections::HashSet;
use std::sync::RwLock;

/// Known operating system kernel, window manager, and desktop compositor binaries.
const SYSTEM_CRITICAL_NAMES: &[&str] = &[
    // macOS
    "kernel_task",
    "launchd",
    "WindowServer",
    "loginwindow",
    "Dock",
    "Finder",
    "coreaudiod",
    "ControlCenter",
    "SystemUIServer",
    // Linux
    "systemd",
    "init",
    "kthreadd",
    "Xorg",
    "wayland",
    "gnome-shell",
    "kwin",
    "plasmashell",
    "sway",
    "pipewire",
    "pulseaudio",
    // Windows
    "System",
    "smss.exe",
    "csrss.exe",
    "wininit.exe",
    "services.exe",
    "lsass.exe",
    "svchost.exe",
    "dwm.exe",
    "explorer.exe",
    "audiodg.exe",
];

/// Active development environments, shells, and build tools.
const DEVELOPER_PROTECTED_NAMES: &[&str] = &[
    "zsh",
    "bash",
    "sh",
    "fish",
    "tmux",
    "Terminal",
    "iTerm2",
    "alacritty",
    "kitty",
    "wezterm",
    "cargo",
    "rustc",
    "git",
    "docker",
    "dockerd",
    "containerd",
];

/// Critical communication and media tools.
const COMMUNICATION_PROTECTED_NAMES: &[&str] = &[
    "zoom.us",
    "Microsoft Teams",
    "Webex",
    "FaceTime",
    "obs",
    "obs64",
    "audacity",
];

/// Whitelist manager tracking protected processes and user-pinned exclusions.
#[derive(Debug, Default)]
pub struct ProcessWhitelist {
    /// User-pinned application names that should never be hibernated.
    pinned_apps: RwLock<HashSet<String>>,
    /// User-pinned process IDs.
    pinned_pids: RwLock<HashSet<u32>>,
}

impl ProcessWhitelist {
    /// Creates a new whitelist with empty user preferences.
    pub fn new() -> Self {
        Self {
            pinned_apps: RwLock::new(HashSet::new()),
            pinned_pids: RwLock::new(HashSet::new()),
        }
    }

    /// Adds an application name to the user's protected list.
    ///
    /// @param app_name Canonical application name.
    pub fn pin_app(&self, app_name: &str) {
        if let Ok(mut lock) = self.pinned_apps.write() {
            lock.insert(app_name.to_lowercase());
        }
    }

    /// Removes an application name from the user's protected list.
    ///
    /// @param app_name Canonical application name.
    pub fn unpin_app(&self, app_name: &str) {
        if let Ok(mut lock) = self.pinned_apps.write() {
            lock.remove(&app_name.to_lowercase());
        }
    }

    /// Pins a specific process ID.
    ///
    /// @param pid Operating system process ID.
    pub fn pin_pid(&self, pid: u32) {
        if let Ok(mut lock) = self.pinned_pids.write() {
            lock.insert(pid);
        }
    }

    /// Unpins a specific process ID.
    ///
    /// @param pid Operating system process ID.
    pub fn unpin_pid(&self, pid: u32) {
        if let Ok(mut lock) = self.pinned_pids.write() {
            lock.remove(&pid);
        }
    }

    /// Checks if a process is protected from suspension by system safety policies or user pins.
    ///
    /// @param pid Operating system process ID.
    /// @param name Executable or application name.
    /// @return true if process is protected and must NOT be suspended, false otherwise.
    pub fn is_protected(&self, pid: u32, name: &str) -> bool {
        // PID 0 (kernel) and PID 1 (init/launchd) are always protected
        if pid <= 1 {
            return true;
        }

        // Check user pinned PIDs
        if let Ok(lock) = self.pinned_pids.read() {
            if lock.contains(&pid) {
                return true;
            }
        }

        let lower_name: String = name.to_lowercase();

        // Check user pinned app names
        if let Ok(lock) = self.pinned_apps.read() {
            if lock.iter().any(|pinned| lower_name.contains(pinned)) {
                return true;
            }
        }

        // Check system critical
        if SYSTEM_CRITICAL_NAMES.iter().any(|sys| lower_name.contains(&sys.to_lowercase())) {
            return true;
        }

        // Check developer tools
        if DEVELOPER_PROTECTED_NAMES.iter().any(|dev| lower_name == dev.to_lowercase()) {
            return true;
        }

        // Check communications
        if COMMUNICATION_PROTECTED_NAMES.iter().any(|comm| lower_name.contains(&comm.to_lowercase())) {
            return true;
        }

        false
    }
}
