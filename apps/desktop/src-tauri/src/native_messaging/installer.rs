//! 1-Click browser Native Messaging manifest installer.
//!
//! Registers the local native host manifest for Google Chrome, Brave,
//! Microsoft Edge, Arc, and Mozilla Firefox.

use std::fs::{create_dir_all, File};
use std::io::Write;
use std::path::{Path, PathBuf};

/// Target browser flavor for manifest registration.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum SupportedBrowser {
    /// Google Chrome.
    Chrome,
    /// Brave Browser.
    Brave,
    /// Microsoft Edge.
    Edge,
    /// Arc Browser.
    Arc,
    /// Mozilla Firefox.
    Firefox,
}

impl SupportedBrowser {
    /// Returns manifest directory location on macOS.
    pub fn macos_manifest_dir(&self, home: &Path) -> PathBuf {
        match self {
            Self::Chrome => home.join("Library/Application Support/Google/Chrome/NativeMessagingHosts"),
            Self::Brave => home.join("Library/Application Support/BraveSoftware/Brave-Browser/NativeMessagingHosts"),
            Self::Edge => home.join("Library/Application Support/Microsoft Edge/NativeMessagingHosts"),
            Self::Arc => home.join("Library/Application Support/Arc/User Data/NativeMessagingHosts"),
            Self::Firefox => home.join("Library/Application Support/Mozilla/NativeMessagingHosts"),
        }
    }
}

/// Generates the manifest JSON content for Chromium-based browsers.
pub fn generate_chromium_manifest(host_binary_path: &str) -> String {
    format!(
        r#"{{
  "name": "com.voltzity.bridge",
  "description": "Voltzity Native Messaging Host",
  "path": "{}",
  "type": "stdio",
  "allowed_origins": [
    "chrome-extension://*",
    "chrome-extension://knldjmfmopnoolmfdklidjlbeooddldm/"
  ]
}}"#,
        host_binary_path
    )
}

/// Generates the manifest JSON content for Mozilla Firefox.
pub fn generate_firefox_manifest(host_binary_path: &str) -> String {
    format!(
        r#"{{
  "name": "com.voltzity.bridge",
  "description": "Voltzity Native Messaging Host",
  "path": "{}",
  "type": "stdio",
  "allowed_extensions": [
    "bridge@voltzity.com"
  ]
}}"#,
        host_binary_path
    )
}

/// Registers native messaging manifest for the specified browser.
///
/// @param browser Target browser.
/// @param custom_binary_path Optional override for host binary path.
/// @return Result with written manifest path.
pub fn install_manifest(
    browser: SupportedBrowser,
    custom_binary_path: Option<&str>,
) -> std::io::Result<PathBuf> {
    let home = std::env::var_os("HOME")
        .map(PathBuf::from)
        .unwrap_or_else(|| PathBuf::from("/"));

    let manifest_dir = browser.macos_manifest_dir(&home);
    create_dir_all(&manifest_dir)?;

    let manifest_path = manifest_dir.join("com.voltzity.bridge.json");
    let bin_path = custom_binary_path.unwrap_or("/Applications/Voltzity.app/Contents/MacOS/Voltzity");

    let content = match browser {
        SupportedBrowser::Firefox => generate_firefox_manifest(bin_path),
        _ => generate_chromium_manifest(bin_path),
    };

    let mut file = File::create(&manifest_path)?;
    file.write_all(content.as_bytes())?;
    Ok(manifest_path)
}
