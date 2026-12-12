//! 1-Click browser Native Messaging manifest installer.
//!
//! Registers the local native host manifest for Google Chrome, Brave,
//! Microsoft Edge, Arc, and Mozilla Firefox.

use serde::Serialize;
use std::fs::{create_dir_all, File};
use std::io::Write;
use std::path::{Path, PathBuf};
use std::str::FromStr;

/// Published Chromium extension ID permitted to connect to the native messaging host.
const CHROMIUM_EXTENSION_ORIGIN: &str = "chrome-extension://knldjmfmopnoolmfdklidjlbeooddldm/";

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

impl FromStr for SupportedBrowser {
    type Err = String;

    fn from_str(s: &str) -> Result<Self, Self::Err> {
        match s.trim().to_lowercase().as_str() {
            "chrome" => Ok(Self::Chrome),
            "brave" => Ok(Self::Brave),
            "edge" => Ok(Self::Edge),
            "arc" => Ok(Self::Arc),
            "firefox" => Ok(Self::Firefox),
            other => Err(format!("Unsupported browser: {}", other)),
        }
    }
}

impl SupportedBrowser {
    /// Returns manifest directory location on macOS.
    pub fn macos_manifest_dir(&self, home: &Path) -> PathBuf {
        match self {
            Self::Chrome => {
                home.join("Library/Application Support/Google/Chrome/NativeMessagingHosts")
            }
            Self::Brave => home.join(
                "Library/Application Support/BraveSoftware/Brave-Browser/NativeMessagingHosts",
            ),
            Self::Edge => {
                home.join("Library/Application Support/Microsoft Edge/NativeMessagingHosts")
            }
            Self::Arc => home.join("Library/Application Support/Arc/User Data/NativeMessagingHosts"),
            Self::Firefox => home.join("Library/Application Support/Mozilla/NativeMessagingHosts"),
        }
    }
}

/// Serializable Chromium Native Messaging manifest schema.
#[derive(Serialize)]
struct ChromiumManifest<'a> {
    name: &'a str,
    description: &'a str,
    path: &'a str,
    #[serde(rename = "type")]
    manifest_type: &'a str,
    allowed_origins: [&'a str; 1],
}

/// Serializable Firefox Native Messaging manifest schema.
#[derive(Serialize)]
struct FirefoxManifest<'a> {
    name: &'a str,
    description: &'a str,
    path: &'a str,
    #[serde(rename = "type")]
    manifest_type: &'a str,
    allowed_extensions: [&'a str; 1],
}

/// Generates the manifest JSON content for Chromium-based browsers.
pub fn generate_chromium_manifest(host_binary_path: &str) -> String {
    let manifest = ChromiumManifest {
        name: "com.voltzity.bridge",
        description: "Voltzity Native Messaging Host",
        path: host_binary_path,
        manifest_type: "stdio",
        allowed_origins: [CHROMIUM_EXTENSION_ORIGIN],
    };
    serde_json::to_string_pretty(&manifest).unwrap_or_default()
}

/// Generates the manifest JSON content for Mozilla Firefox.
pub fn generate_firefox_manifest(host_binary_path: &str) -> String {
    let manifest = FirefoxManifest {
        name: "com.voltzity.bridge",
        description: "Voltzity Native Messaging Host",
        path: host_binary_path,
        manifest_type: "stdio",
        allowed_extensions: ["bridge@voltzity.com"],
    };
    serde_json::to_string_pretty(&manifest).unwrap_or_default()
}

/// Registers the native messaging manifest for the specified browser.
///
/// # Arguments
/// * `browser` - Target browser flavor.
/// * `custom_binary_path` - Optional override for host binary path; defaults to current executable.
///
/// # Errors
/// Returns an `io::Error` if the home directory cannot be resolved or writing the manifest fails.
pub fn install_manifest(
    browser: SupportedBrowser,
    custom_binary_path: Option<&str>,
) -> std::io::Result<PathBuf> {
    let home = voltzity_core::utils::resolve_home_dir()
        .map_err(|e| std::io::Error::new(std::io::ErrorKind::NotFound, e.to_string()))?;

    let manifest_dir = browser.macos_manifest_dir(&home);
    create_dir_all(&manifest_dir)?;

    let manifest_path = manifest_dir.join("com.voltzity.bridge.json");
    let resolved_exe = std::env::current_exe()
        .ok()
        .map(|p| p.to_string_lossy().into_owned())
        .unwrap_or_else(|| "/Applications/Voltzity.app/Contents/MacOS/Voltzity".to_string());
    let bin_path = custom_binary_path.unwrap_or(&resolved_exe);

    let content = match browser {
        SupportedBrowser::Firefox => generate_firefox_manifest(bin_path),
        _ => generate_chromium_manifest(bin_path),
    };

    let mut file = File::create(&manifest_path)?;
    file.write_all(content.as_bytes())?;
    Ok(manifest_path)
}
