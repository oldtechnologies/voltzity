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

    /// Returns a sorted list of user-pinned application names.
    pub fn list_pinned_apps(&self) -> Vec<String> {
        if let Ok(lock) = self.pinned_apps.read() {
            let mut apps: Vec<String> = lock.iter().cloned().collect();
            apps.sort();
            apps
        } else {
            Vec::new()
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
    /// # Arguments
    /// * `pid` - Operating system process ID.
    /// * `name` - Executable or application name.
    ///
    /// # Returns
    /// `true` if the process is protected and must NOT be suspended, `false` otherwise.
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

        // Check user pinned app names (only allocate lowercase string if pins exist)
        if let Ok(lock) = self.pinned_apps.read() {
            if !lock.is_empty() {
                let lower_name = name.to_lowercase();
                if lock.iter().any(|pinned| lower_name.contains(pinned)) {
                    return true;
                }
            }
        }

        // Zero-allocation ASCII case-insensitive checks for static protection lists
        if SYSTEM_CRITICAL_NAMES
            .iter()
            .any(|sys| contains_ignore_ascii_case(name, sys))
        {
            return true;
        }

        if DEVELOPER_PROTECTED_NAMES
            .iter()
            .any(|dev| name.eq_ignore_ascii_case(dev))
        {
            return true;
        }

        if COMMUNICATION_PROTECTED_NAMES
            .iter()
            .any(|comm| contains_ignore_ascii_case(name, comm))
        {
            return true;
        }

        false
    }
}

/// Performs an allocation-free ASCII case-insensitive substring check.
fn contains_ignore_ascii_case(haystack: &str, needle: &str) -> bool {
    if needle.is_empty() {
        return true;
    }
    if needle.len() > haystack.len() {
        return false;
    }
    haystack
        .as_bytes()
        .windows(needle.len())
        .any(|window| window.eq_ignore_ascii_case(needle.as_bytes()))
}
